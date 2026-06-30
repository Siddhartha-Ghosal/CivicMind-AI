import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, Image as ImageIcon, MapPin, Sparkles, Check, 
  AlertTriangle, ArrowRight, Loader2, RefreshCw, Download 
} from 'lucide-react';
import L from 'leaflet';
import { CivicIssue, CivicMindAnalysis, Location } from '../types';
import { submitCivicIssue } from '../dbService';

interface ReportPageProps {
  userId: string;
  userName: string;
  userPhoto: string;
  issues: CivicIssue[]; // Pass existing issues for duplicates / hotspot counts
  setCurrentTab: (tab: string) => void;
  setSelectedIssueId: (id: string | null) => void;
  theme?: 'dark' | 'light';
}

const STEPS = [
  { label: 'Visual Recognition', desc: 'Analyzing image details with Gemini Vision' },
  { label: 'Smart Categorization', desc: 'Classifying category, severity & generating title' },
  { label: 'Impact Assessment', desc: 'Estimating public safety hazard & urgency' },
  { label: 'Location Intelligence', desc: 'Checking past issues & density within 500m' },
  { label: 'Prediction & Insights', desc: 'Calculating hotspot probability & resolution timeline' },
  { label: 'Auto Report Generation', desc: 'Writing formal complaint petition for authorities' }
];

export default function ReportPage({ 
  userId, 
  userName, 
  userPhoto,
  issues,
  setCurrentTab,
  setSelectedIssueId,
  theme = 'dark'
}: ReportPageProps) {
  const [image, setImage] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [location, setLocation] = useState<Location>({
    lat: 12.9716,
    lng: 77.5946,
    address: 'M.G. Road, Ashok Nagar, Bengaluru, Karnataka 560001'
  });

  const [analyzing, setAnalyzing] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [aiAnalysis, setAiAnalysis] = useState<CivicMindAnalysis | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerInstanceRef = useRef<L.Marker | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Check if map instance already exists, destroy if so (prevents container already initialized error)
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [location.lat, location.lng],
      zoom: 15,
      zoomControl: true,
      attributionControl: false
    });

    L.tileLayer(
      theme === 'light'
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', 
      { maxZoom: 20 }
    ).addTo(map);

    // Custom orange marker icon
    const orangeIcon = L.divIcon({
      html: `<div class="w-8 h-8 bg-orange-500 rounded-full border-2 border-white flex items-center justify-center text-slate-950 shadow-lg shadow-orange-500/50">
               <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map-pin"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.74a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
             </div>`,
      className: 'custom-pin',
      iconSize: [32, 32],
      iconAnchor: [16, 32]
    });

    const marker = L.marker([location.lat, location.lng], {
      draggable: true,
      icon: orangeIcon
    }).addTo(map);

    markerInstanceRef.current = marker;
    mapInstanceRef.current = map;

    // Handle marker dragging
    marker.on('dragend', async () => {
      const { lat, lng } = marker.getLatLng();
      const updatedLoc = { ...location, lat, lng };
      setLocation(updatedLoc);
      
      // Perform simple reverse geocoding via OpenStreetMap Nominatim
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
        const data = await response.json();
        if (data && data.display_name) {
          setLocation({
            lat,
            lng,
            address: data.display_name
          });
        }
      } catch (err) {
        console.warn("Reverse geocoding failed, keeping previous address:", err);
      }
    });

    // Handle map clicks
    map.on('click', async (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setLocation(prev => ({ ...prev, lat, lng }));

      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
        const data = await response.json();
        if (data && data.display_name) {
          setLocation({
            lat,
            lng,
            address: data.display_name
          });
        }
      } catch (err) {
        console.warn("Reverse geocoding failed, keeping previous address:", err);
      }
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update map center when coordinates change
  const updateMapMarker = (lat: number, lng: number) => {
    if (mapInstanceRef.current && markerInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 15);
      markerInstanceRef.current.setLatLng([lat, lng]);
    }
  };

  // Browser Geolocation API
  const handleAutoGPS = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let address = 'Detected GPS Location, India';

        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await response.json();
          if (data && data.display_name) {
            address = data.display_name;
          }
        } catch (err) {
          console.warn("Reverse geocoding failed:", err);
        }

        const newLoc = { lat: latitude, lng: longitude, address };
        setLocation(newLoc);
        updateMapMarker(latitude, longitude);
        setGpsLoading(false);
      },
      (error) => {
        console.error("GPS detection error:", error);
        alert("Unable to detect coordinates. Please select manually on the map.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // File picker handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImage(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImage(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    } else {
      alert("Please upload a valid image file.");
    }
  };

  // Calculate nearby issues in a 500m radius
  const getNearbyIssuesCount = () => {
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371; // Earth radius in km

    let count = 0;
    for (const issue of issues) {
      if (issue.status === 'Resolved') continue;
      const dLat = toRad(issue.location.lat - location.lat);
      const dLon = toRad(issue.location.lng - location.lng);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(location.lat)) *
          Math.cos(toRad(issue.location.lat)) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c; // in km

      if (distance <= 0.5) { // 500 meters
        count++;
      }
    }
    return count;
  };

  // Trigger CivicMind AI Analysis
  const handleAnalyzeWithAI = async () => {
    if (!image) return;

    setAnalyzing(true);
    setAiAnalysis(null);
    setError(null);
    setActiveStep(0);

    const nearbyCount = getNearbyIssuesCount();

    // Trigger step-by-step progress simulation
    const stepsInterval = setInterval(() => {
      setActiveStep(prev => {
        if (prev < STEPS.length - 1) {
          return prev + 1;
        } else {
          clearInterval(stepsInterval);
          return prev;
        }
      });
    }, 1500);

    try {
      const response = await fetch('/api/civicmind', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          image,
          lat: location.lat,
          lng: location.lng,
          nearbyCount,
          address: location.address
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'AI Analysis failed');
      }

      // Keep showing steps for at least a few seconds for visual rhythm, or display if completed
      clearInterval(stepsInterval);
      setActiveStep(STEPS.length); // complete all steps
      setAiAnalysis(data);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Unable to analyze this image. Please ensure your Gemini API key is configured correctly.");
      clearInterval(stepsInterval);
      setAnalyzing(false);
      setActiveStep(-1);
    }
  };

  // Confirm Submission to Firestore
  const handleConfirmAndSubmit = async () => {
    if (!image || !aiAnalysis) return;

    setSubmitting(true);
    setError(null);

    try {
      const issueId = await submitCivicIssue(userId, userName, userPhoto, {
        title: aiAnalysis.title,
        description: description || aiAnalysis.visualRecognition,
        category: aiAnalysis.category,
        severity: aiAnalysis.severity,
        location,
        imageUrl: image,
        aiAnalysis,
        imageVerified: aiAnalysis.imageVerified || false
      });

      // Jump to issue detail view
      setSelectedIssueId(issueId);
      setCurrentTab('issue-detail');
    } catch (err: any) {
      console.error("Firestore submission failed:", err);
      setError("Failed to save report. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div id="report-page-container" className="max-w-4xl mx-auto px-4 py-12 text-slate-100">
      <div className="flex items-center space-x-3 mb-8">
        <div className="bg-[#F97316]/10 border border-orange-500/30 p-2.5 rounded-2xl text-[#F97316]">
          <Sparkles className="h-6 w-6 animate-pulse" />
        </div>
        <div>
          <h1 className="font-sans font-black text-3xl text-white tracking-tight">Report Civic Issue</h1>
          <p className="text-slate-400 text-sm">Empower your locality using autonomous location and vision diagnostics</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        {/* LEFT COLUMN: Upload & Location */}
        <div className="space-y-6">
          {/* Image Upload Zone */}
          <div 
            id="drop-zone"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all duration-300 relative group flex flex-col items-center justify-center min-h-[300px] overflow-hidden ${
              image 
                ? 'border-[#F97316]/40 bg-[#1E293B]/40' 
                : 'border-slate-800 hover:border-[#F97316]/30 bg-[#1E293B]/20 hover:bg-[#1E293B]/40'
            }`}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />

            {image ? (
              <div className="absolute inset-0 w-full h-full">
                <img 
                  src={image} 
                  alt="Uploaded Preview" 
                  className="w-full h-full object-cover" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent flex items-end justify-center pb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <span className="bg-[#F97316] text-white font-sans font-bold text-xs px-3 py-1.5 rounded-full shadow-lg flex items-center space-x-1">
                    <RefreshCw className="h-3 w-3" />
                    <span>Replace Image</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="bg-[#0B1222] p-4 rounded-full border border-slate-800 text-slate-400 group-hover:text-[#F97316] group-hover:border-[#F97316]/20 mb-4 transition-all duration-300">
                  <Upload className="h-8 w-8" />
                </div>
                <p className="font-sans font-bold text-slate-300 group-hover:text-white transition-colors duration-200">
                  Drag & Drop civic issue image
                </p>
                <p className="text-slate-500 font-sans text-xs mt-1.5">
                  or click to select file from device
                </p>
              </div>
            )}
          </div>

          {/* Location Picker Section */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2 text-slate-200">
                <MapPin className="h-5 w-5 text-[#F97316]" />
                <span className="font-sans font-bold">Issue Location</span>
              </div>
              <button
                type="button"
                onClick={handleAutoGPS}
                disabled={gpsLoading}
                className="flex items-center space-x-1 text-xs font-mono font-bold bg-[#F97316]/10 border border-orange-500/20 px-2.5 py-1.5 rounded-xl text-[#F97316] hover:bg-orange-500/20 transition-all duration-200 disabled:opacity-50"
              >
                {gpsLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <MapPin className="h-3 w-3" />}
                <span>Auto GPS</span>
              </button>
            </div>

            {/* Leaflet Map Selector container */}
            <div 
              ref={mapContainerRef} 
              className="w-full h-48 rounded-2xl overflow-hidden mb-4 border border-slate-800/80 shadow-inner z-10" 
            />

            <div className="flex flex-col space-y-1.5">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Address details</span>
              <p className="text-xs text-slate-300 font-sans bg-[#0B1222] p-3 rounded-xl border border-slate-800/50 leading-relaxed">
                {location.address}
              </p>
            </div>
          </div>

          {/* Description details input */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6">
            <label className="block text-sm font-bold text-slate-300 mb-2 font-sans">
              Additional Details (Optional)
            </label>
            <textarea
              placeholder="Provide extra details (e.g., street name, landmarks, frequency, municipal ward if known)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#0B1222] text-slate-200 placeholder-slate-600 rounded-2xl border border-slate-800 p-4 focus:border-[#F97316]/50 focus:ring-0 text-sm outline-none transition-all duration-200"
              rows={3}
            />
          </div>

          {/* Analyze with CivicMind AI button */}
          <button
            type="button"
            disabled={!image || analyzing}
            onClick={handleAnalyzeWithAI}
            className="w-full bg-[#F97316] hover:bg-orange-600 text-white font-sans font-black py-4 px-6 rounded-2xl shadow-xl shadow-orange-500/10 hover:shadow-orange-500/25 disabled:opacity-40 disabled:hover:shadow-none flex items-center justify-center space-x-2 text-base tracking-wide cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Processing AI Pipeline...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5 fill-white" />
                <span>Analyze with CivicMind AI</span>
              </>
            )}
          </button>
        </div>

        {/* RIGHT COLUMN: AI pipeline stepper or analysis results card */}
        <div className="space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-3xl p-5 text-red-400 text-sm leading-relaxed">
              <div className="flex items-center space-x-2 mb-2 font-bold font-sans">
                <AlertTriangle className="h-4 w-4" />
                <span>Analysis Encountered an Error</span>
              </div>
              <p className="font-sans text-xs">{error}</p>
            </div>
          )}

          {/* 6-step animated AI pipeline progress flow */}
          {analyzing && !aiAnalysis && (
            <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 relative">
              <h3 className="font-sans font-bold text-slate-200 mb-6 flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#F97316]" />
                <span>CivicMind Autonomous Process</span>
              </h3>

              <div className="space-y-5">
                {STEPS.map((step, idx) => {
                  const isActive = activeStep === idx;
                  const isCompleted = activeStep > idx;
                  return (
                    <div 
                      key={idx} 
                      className={`flex space-x-4 items-start transition-all duration-300 ${
                        isActive ? 'opacity-100 scale-[1.02]' : isCompleted ? 'opacity-70' : 'opacity-30'
                      }`}
                    >
                      {/* Step node indicator */}
                      <div className="relative flex items-center justify-center mt-1">
                        {isCompleted ? (
                          <div className="bg-[#F97316] p-1 rounded-full text-white font-black">
                            <Check className="h-3 w-3 stroke-[3px]" />
                          </div>
                        ) : isActive ? (
                          <div className="bg-[#F97316]/20 border-2 border-[#F97316] p-2 rounded-full text-[#F97316] animate-pulse">
                            <div className="h-1.5 w-1.5 bg-[#F97316] rounded-full" />
                          </div>
                        ) : (
                          <div className="bg-[#0B1222] border border-slate-800 p-2 rounded-full text-slate-600">
                            <div className="h-1.5 w-1.5 bg-slate-850 rounded-full" />
                          </div>
                        )}
                        {idx < STEPS.length - 1 && (
                          <div className={`absolute top-6 left-1/2 -translate-x-1/2 w-0.5 h-8 border-l ${
                            isCompleted ? 'border-[#F97316]' : 'border-slate-800'
                          }`} />
                        )}
                      </div>

                      {/* Step Labels */}
                      <div>
                        <p className={`font-sans font-bold text-sm ${isActive ? 'text-[#F97316]' : 'text-slate-300'}`}>
                          Step {idx + 1} — {step.label}
                        </p>
                        <p className="text-xs text-slate-500 font-sans mt-0.5">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* AI Analysis Card with results */}
          {aiAnalysis && (
            <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6 relative overflow-hidden animate-fadeIn">
              <div className="absolute top-0 right-0 bg-[#F97316] text-white font-sans font-bold text-[10px] uppercase tracking-wider px-3.5 py-1 rounded-bl-xl shadow-md">
                Verified Diagnostics
              </div>

              <div className="border-b border-slate-800 pb-4">
                <span className="text-[10px] font-mono text-[#F97316] uppercase tracking-widest font-bold">CivicMind Diagnosis</span>
                <h2 className="font-sans font-black text-xl text-white mt-1 leading-snug">{aiAnalysis.title}</h2>
              </div>

              {/* Grid stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#0B1222] p-3 rounded-2xl border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Category</span>
                  <p className="text-sm font-sans font-bold text-slate-200 mt-0.5">{aiAnalysis.category}</p>
                </div>
                <div className="bg-[#0B1222] p-3 rounded-2xl border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Severity</span>
                  <p className="text-sm font-sans font-bold text-[#F97316] mt-0.5">{aiAnalysis.severity}</p>
                </div>
                <div className="bg-[#0B1222] p-3 rounded-2xl border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Public Risk</span>
                  <p className="text-sm font-sans font-bold text-red-400 mt-0.5">{aiAnalysis.impactAssessment.publicSafetyRisk}</p>
                </div>
                <div className="bg-[#0B1222] p-3 rounded-2xl border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Urgency Score</span>
                  <p className="text-sm font-sans font-bold text-slate-200 mt-0.5">{aiAnalysis.impactAssessment.urgencyScore} / 10</p>
                </div>
              </div>

              {/* Visual Recognition description */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Visual Findings</span>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">{aiAnalysis.visualRecognition}</p>
              </div>

              {/* Location density intelligence */}
              <div className="bg-[#0B1222] p-4 border border-slate-800 rounded-2xl space-y-1.5">
                <span className="text-[10px] font-mono text-[#F97316] uppercase font-bold tracking-wider">Location Intelligence</span>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">
                  Duplicates nearby: <span className="font-mono text-[#F97316] font-bold">{aiAnalysis.locationIntelligence.duplicateCount}</span>
                </p>
                <p className="text-xs text-slate-400 font-sans italic leading-normal">
                  "{aiAnalysis.locationIntelligence.recurringNotes}"
                </p>
              </div>

              {/* Predictions */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Recurrence Risk</span>
                  <p className="text-xs font-sans font-bold text-[#F97316]">{aiAnalysis.predictionInsights.recurrenceProbability}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Resolution Timeline</span>
                  <p className="text-xs font-sans font-bold text-slate-300">~{aiAnalysis.predictionInsights.timelineWeeks} Weeks</p>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="border-t border-slate-800 pt-5 space-y-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmAndSubmit}
                  className="w-full bg-[#F97316] hover:bg-orange-600 text-white font-sans font-bold py-3 px-5 rounded-2xl flex items-center justify-center space-x-2 transition-all duration-200 shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20"
                >
                  {submitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <Check className="h-5 w-5 stroke-[3px]" />
                      <span>Confirm & File Complaint</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-center text-slate-500 font-mono">
                  Filing earns you <span className="text-orange-400 font-bold">+10 points</span>. Verify milestones on leaderboard.
                </p>
              </div>
            </div>
          )}

          {/* Empty right state */}
          {!analyzing && !aiAnalysis && (
            <div className="bg-[#1E293B]/10 border border-slate-800 rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[350px]">
              <div className="bg-[#1E293B]/60 p-4 rounded-full border border-slate-800 mb-4 text-slate-600 animate-bounce">
                <ImageIcon className="h-8 w-8" />
              </div>
              <p className="font-sans font-semibold text-slate-400 text-sm">Waiting for issue diagnostics</p>
              <p className="text-xs text-slate-600 mt-1 max-w-xs leading-relaxed font-sans">
                Upload a photo of the problem and trigger "Analyze with CivicMind AI" to activate our autonomous verification engine.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
