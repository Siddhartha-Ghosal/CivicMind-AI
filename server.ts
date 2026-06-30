import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Set up body parser with size limits for base64 image uploads
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

// Initialize Gemini SDK lazily with telemetry headers as per gemini-api skill rules
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Please set it in AI Studio Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || 'MOCK_KEY',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Helper to delay execution
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper function to call Gemini with exponential backoff on 429 rate limit / RESOURCE_EXHAUSTED errors
async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 5, initialDelay = 3000): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: any) {
      attempt++;
      const isRateLimit = err?.status === 429 || 
                          err?.statusCode === 429 || 
                          err?.code === 429 || 
                          String(err).includes('RESOURCE_EXHAUSTED') || 
                          String(err).includes('quota') ||
                          String(err?.message || '').includes('quota') ||
                          String(err?.message || '').includes('429');
      
      if (isRateLimit && attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
        console.warn(`[Gemini Rate Limit] Attempt ${attempt} hit 429/quota error. Retrying in ${(delay / 1000).toFixed(1)}s...`);
        await sleep(delay);
        continue;
      }
      throw err;
    }
  }
}

// API endpoint for CivicMind AI Agent
app.post('/api/civicmind', async (req, res) => {
  try {
    const { image, lat, lng, nearbyCount, address } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image is required for CivicMind analysis' });
    }

    // Clean base64 string
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    const mimeType = image.match(/^data:(image\/\w+);base64,/)?.[1] || 'image/jpeg';

    const ai = getGeminiClient();

    const prompt = `
      You are CivicMind, the core autonomous AI agent brain for "Community Hero" — a civic issue reporting platform in India.
      Analyze this image of a local civic issue and provide a structured JSON response.
      
      The user is reporting this issue from the following context:
      - Latitude: ${lat || 'Unknown'}
      - Longitude: ${lng || 'Unknown'}
      - Address/Location: ${address || 'Local Community'}
      - Past unresolved issues reported in a 500m radius: ${nearbyCount || 0}
      
      You must perform a multi-step analytical analysis and return a single, valid JSON object containing exactly these fields:
      
      1. "visualRecognition": String describing what civic issue is visually identified in the image and its immediate surroundings.
      2. "category": String. Must be exactly one of: "Pothole" | "Water Leakage" | "Broken Streetlight" | "Waste Management" | "Public Property Damage" | "Other".
      3. "severity": String. Must be exactly one of: "Low" | "Medium" | "High" | "Critical". Base this on public safety risk, damage scale, and blockages.
      4. "title": A short, highly professional, descriptive complaint title (e.g., "Deep potholes hazardous to two-wheelers near Main Market Road").
      5. "impactAssessment": An object with:
         - "peopleAffected": Number (estimated daily affected people based on the location type/hazard, e.g., 250)
         - "publicSafetyRisk": String (one of "Low" | "Medium" | "High" | "Critical")
         - "urgencyScore": Number (1 to 10 scale)
      6. "locationIntelligence": An object with:
         - "duplicateFound": Boolean (true if nearbyCount > 0)
         - "duplicateCount": Number (same as nearbyCount)
         - "previousIssuesNearby": Number (same as nearbyCount)
         - "recurringNotes": String summarizing if this area has an active density of unresolved issues, e.g., "Active issues reported in the vicinity suggest systemic maintenance requirements."
      7. "predictionInsights": An object with:
         - "recurrenceProbability": String (one of "Low" | "Medium" | "High")
         - "timelineWeeks": Number (estimated realistic timeline in weeks for municipal resolution, e.g., 2 for simple trash, 4 for streetlights, 6 for potholes)
         - "hotspotDetected": Boolean (true if nearbyCount is 3 or more)
      8. "authorityLetter": A highly professional, formal complaint letter addressed to the Municipal Commissioner of the local Municipal Corporation (e.g., Ward Officer / Municipal Corporation Officer).
         - Include a formal Subject line.
         - Mention the specific issue title, location description, estimated daily public impact (${lat}, ${lng}, address: ${address || 'specified area'}), severity level, and a polite but firm request for urgent resolution.
         - Do not include empty placeholders like [Your Name] or [Date] in the letter. Use "Community Hero Citizen Network" as the sign-off, and the current date (June 2026). Keep the tone authoritative, constructive, and aligned with Indian civic administrative communication style.
      9. "imageVerified": Boolean. True if the image is a realistic, real-world outdoor photograph representing a civic issue matching the identified category. False if the image is an illustration, drawing, vector, 3D render, cartoon, diagram, map, or unrelated content (like a pet, office interior, luxury vehicle, space rocket, abstract image, or concert).
         
      Return ONLY a raw JSON block. Do not wrap it in markdown code fences like \`\`\`json. Just the JSON text itself.
    `;

    let responseText = '';
    
    // Attempt with gemini-2.5-flash as requested
    try {
      const response = await callGeminiWithRetry<any>(() => ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          prompt
        ],
        config: {
          responseMimeType: 'application/json'
        }
      }));
      responseText = response.text || '';
    } catch (primaryError) {
      console.warn("Failed to analyze with gemini-2.5-flash, trying fallback to gemini-2.0-flash:", primaryError);
      const response = await callGeminiWithRetry<any>(() => ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          prompt
        ],
        config: {
          responseMimeType: 'application/json'
        }
      }));
      responseText = response.text || '';
    }

    // Clean up responses that still contain markdown code blocks
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.substring(7);
    }
    if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.substring(3);
    }
    if (cleanedText.endsWith('```')) {
      cleanedText = cleanedText.substring(0, cleanedText.length - 3);
    }
    cleanedText = cleanedText.trim();

    const analysisData = JSON.parse(cleanedText);
    res.json(analysisData);

  } catch (error: any) {
    console.error('CivicMind analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze image. Please try again.',
      details: error.message 
    });
  }
});

// Helper function to verify an image using Gemini vision model
async function verifyImageWithGemini(ai: any, imageUrl: string, title: string, description: string, category: string): Promise<{ matches: boolean; reason: string }> {
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) {
      return { matches: false, reason: `Failed to download image from Unsplash, status: ${res.status}` };
    }
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = buffer.toString('base64');
    const mimeType = res.headers.get('content-type') || 'image/jpeg';

    const prompt = `
      You are an AI quality assurance inspector for "Community Hero" — a civic issue reporting platform in India.
      Your task is to verify if this image is a realistic, real-world photograph that visually matches the following reported incident.

      Incident Details:
      - Classified Category: ${category}
      - Title: "${title}"
      - Description: "${description}"

      Visual Quality & Content Guidelines:
      1. The image must be a realistic, real-world photograph of the reported civic issue.
      2. It MUST NOT be an illustration, vector art, 3D render, drawing, cartoon, diagram, sketch, painting, or map.
      3. It MUST NOT be an office interior, corporate setting, concert, music show, party, festival, wildlife, outer space, mountains, or a luxury vehicle unrelated to the issue.
      4. The environment should look like an outdoor street, road, highway, lane, public sidewalk, or outdoor urban/rural public space. Prioritize Indian-looking environments, roads, or public spaces whenever possible.
      5. The image must clearly depict the reported issue (or a closely related representative scene).
      6. If it's a "Broken Streetlight", it should show a dark street, a streetlight pole, or an inactive streetlight at night, NOT a truck, a brightly lit office, or an unrelated scene.
      7. If it's "Water Leakage", it should show water bursting, spraying, or flooding a street/road, NOT a SpaceX rocket launch or underwater diving.
      8. If it's a "Pothole", it should show an asphalt road crater or road damage, NOT a church interior or beautiful landscape.

      Evaluate the image carefully against these guidelines.
      
      Return a JSON object with:
      {
        "matches": boolean (true if it represents the issue well and is a realistic outdoor photo, false otherwise),
        "reason": "a brief 1-sentence reason for your decision"
      }
    `;

    const response = await callGeminiWithRetry<any>(() => ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        },
        prompt
      ],
      config: {
        responseMimeType: 'application/json'
      }
    }));

    let text = response.text || '';
    let cleanedText = text.trim();
    if (cleanedText.startsWith('```json')) cleanedText = cleanedText.substring(7);
    if (cleanedText.startsWith('```')) cleanedText = cleanedText.substring(3);
    if (cleanedText.endsWith('```')) cleanedText = cleanedText.substring(0, cleanedText.length - 3);
    cleanedText = cleanedText.trim();

    const result = JSON.parse(cleanedText);
    return {
      matches: !!result.matches,
      reason: result.reason || 'No reason provided'
    };
  } catch (err: any) {
    console.error(`Error in verifyImageWithGemini:`, err);
    return { matches: false, reason: `Error during visual verification: ${err.message}` };
  }
}

// API endpoint for AI-assisted Unsplash Image Retrieval and Verification Pipeline
app.post('/api/get-verified-image', async (req, res) => {
  try {
    const { title, description, category: originalCategory } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const ai = getGeminiClient();

    // 1. Classification & Query Generation with Gemini
    const classificationPrompt = `
      You are the core AI planner for "Community Hero".
      You have a reported civic incident:
      - Title: "${title}"
      - Description: "${description}"

      Step 1: Classify this incident into EXACTLY one of these categories:
      - Pothole
      - Water Leakage
      - Broken Streetlight
      - Waste Management
      - Public Property Damage
      - Road Damage
      - Other

      Step 2: Generate a highly specific, 3-5 word Unsplash search query using the incident details and category.
      - Never use generic searches like: "infrastructure", "public issue", "community", "damage", "city".
      - Prioritize Indian-looking streets, roads, public infrastructure and environments whenever possible.
      - Examples:
        - Pothole: "indian pothole road"
        - Water Leakage: "water leakage street india"
        - Broken Streetlight: "broken street light night road"
        - Damaged Bus Shelter: "damaged bus stop shelter"
        - Broken Railing: "road safety railing damaged"
        - Garbage: "garbage dumping street"

      Return a JSON object with:
      {
        "classifiedCategory": "The category from the list above",
        "searchQuery": "The precise 3-5 word Unsplash query"
      }
    `;

    const resClass = await callGeminiWithRetry<any>(() => ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: classificationPrompt,
      config: {
        responseMimeType: 'application/json'
      }
    }));

    let classText = resClass.text || '';
    let cleanedClassText = classText.trim();
    if (cleanedClassText.startsWith('```json')) cleanedClassText = cleanedClassText.substring(7);
    if (cleanedClassText.startsWith('```')) cleanedClassText = cleanedClassText.substring(3);
    if (cleanedClassText.endsWith('```')) cleanedClassText = cleanedClassText.substring(0, cleanedClassText.length - 3);
    cleanedClassText = cleanedClassText.trim();

    const classResult = JSON.parse(cleanedClassText);
    const category = classResult.classifiedCategory || originalCategory || 'Other';
    const query = classResult.searchQuery || `${category} india`;

    console.log(`AI Classified Category: "${category}" | Unsplash Search Query: "${query}"`);

    // 2. Fetch images from Unsplash napi
    let imageUrls: string[] = [];
    try {
      const unsplashRes = await fetch(`https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=15`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
          'Accept': 'application/json'
        }
      });
      if (unsplashRes.ok) {
        const data = await unsplashRes.json();
        if (data && data.results && data.results.length > 0) {
          imageUrls = data.results.map((r: any) => r.urls.regular);
        }
      }
    } catch (err) {
      console.error("Unsplash napi fetch failed:", err);
    }

    // 3. Verify images up to 5 times
    let verifiedImageUrl = "No verified image available";
    let verificationAttempts = 0;
    const maxAttempts = 5;

    for (let i = 0; i < Math.min(imageUrls.length, maxAttempts); i++) {
      if (i > 0) {
        // Space out subsequent visual verification attempts to strictly respect free tier rate limits
        console.log(`[Rate Limit Guard] Sleeping for 3.5s before verifying next Unsplash candidate...`);
        await sleep(3500);
      }

      const currentUrl = imageUrls[i];
      verificationAttempts++;
      console.log(`Verifying image ${verificationAttempts}/${maxAttempts}: ${currentUrl}`);

      const verification = await verifyImageWithGemini(ai, currentUrl, title, description, category);
      if (verification.matches) {
        console.log(`Image verified successfully! Reason: ${verification.reason}`);
        verifiedImageUrl = currentUrl;
        break;
      } else {
        console.log(`Image rejected. Reason: ${verification.reason}`);
      }
    }

    res.json({
      category,
      searchQuery: query,
      verifiedImageUrl,
      verificationAttempts
    });

  } catch (error: any) {
    console.error('get-verified-image error:', error);
    res.json({
      verifiedImageUrl: "No verified image available",
      error: error.message
    });
  }
});

// Start dev server with Vite in non-production, otherwise serve static dist
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log("Serving production build from:", distPath);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
