import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  updateDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  limit, 
  writeBatch,
  increment,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { CivicIssue, UserProfile, BadgeType, CivicMindAnalysis, IssueComment } from './types';

// Error Handling Infrastructure as required by firebase-integration skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Collection references
const issuesCol = collection(db, 'issues');
const usersCol = collection(db, 'users');

// Sample Seed Data of Indian Civic Issues for empty states
const SEED_ISSUES: Omit<CivicIssue, 'id'>[] = [
  {
    title: "Severe pothole cluster on Western Express Highway near Bandra Flyover",
    description: "Multiple deep potholes have formed on the southbound lane just before the Bandra flyover entrance. Extremely hazardous for motorbikes during rains and heavy traffic.",
    category: "Pothole",
    severity: "Critical",
    location: {
      lat: 19.0544,
      lng: 72.8406,
      address: "Western Express Highway, Bandra East, Mumbai, Maharashtra 400051"
    },
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=800&q=80",
    status: "Reported",
    upvotes: ["user_m1", "user_m2"],
    reportedBy: "seed_mumbai_1",
    reportedByName: "Arjun Mehta",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Arjun",
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    points: 10,
    aiAnalysis: {
      visualRecognition: "A cluster of multiple deep asphalt potholes with exposed gravel on a high-speed multi-lane highway.",
      category: "Pothole",
      severity: "Critical",
      title: "Severe pothole cluster on Western Express Highway near Bandra Flyover",
      impactAssessment: {
        peopleAffected: 2500,
        publicSafetyRisk: "Critical",
        urgencyScore: 10
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 4,
        recurringNotes: "Frequent damage reported on this section of WEH during monsoon seasons."
      },
      predictionInsights: {
        recurrenceProbability: "High",
        timelineWeeks: 1,
        hotspotDetected: true
      },
      authorityLetter: "To,\nThe Chief Engineer (Roads),\nBrihanmumbai Municipal Corporation (BMC),\nMumbai, Maharashtra.\n\nSubject: Urgent Repair Notice for Pothole Cluster on Western Express Highway near Bandra Flyover\n\nDear Sir/Madam,\n\nI am writing to draw your attention to a cluster of dangerous potholes on the southbound WEH lane. It presents an extreme hazard, especially to two-wheelers in high traffic. Please initiate urgent repair.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Hazardous crater pothole on Link Road opposite Infiniti Mall",
    description: "A single very deep pothole has opened up right in the middle of Link Road. Vehicles are forced to make sudden lane changes to avoid it, creating a high risk of collisions.",
    category: "Pothole",
    severity: "High",
    location: {
      lat: 19.1415,
      lng: 72.8310,
      address: "New Link Rd, Phase D, Oshiwara, Andheri West, Mumbai, Maharashtra 400053"
    },
    imageUrl: "https://images.unsplash.com/photo-1599740831464-54fd0c3ce367?auto=format&fit=crop&w=800&q=80",
    status: "Verified",
    upvotes: ["user_m1", "user_m2", "user_m3", "user_m4", "user_m5"],
    reportedBy: "seed_mumbai_2",
    reportedByName: "Priya Patil",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Priya",
    createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000,
    points: 25,
    aiAnalysis: {
      visualRecognition: "Single large circular pothole about 12cm deep located on a busy urban road. Significant traffic disruption is visible.",
      category: "Pothole",
      severity: "High",
      title: "Hazardous crater pothole on Link Road opposite Infiniti Mall",
      impactAssessment: {
        peopleAffected: 1800,
        publicSafetyRisk: "High",
        urgencyScore: 8
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 1,
        recurringNotes: "Heavy vehicular load and recent pipeline works have weakened the pavement subgrade."
      },
      predictionInsights: {
        recurrenceProbability: "Medium",
        timelineWeeks: 3,
        hotspotDetected: false
      },
      authorityLetter: "To,\nThe Ward Officer, K-West Ward,\nBrihanmumbai Municipal Corporation (BMC),\nMumbai, Maharashtra.\n\nSubject: Request to Fix Deep Pothole on Link Road, Andheri West\n\nDear Sir/Madam,\n\nWe would like to report a deep crater pothole opposite Infiniti Mall on Link Road. This poses a major traffic hazard. We request swift intervention from the maintenance team.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Major main line pipeline leakage causing street flooding in Lajpat Nagar",
    description: "The underground drinking water pipeline has burst near the market gate. Water has been continuously gushing out for 24 hours, flooding local shops and wasting millions of liters.",
    category: "Water Leakage",
    severity: "High",
    location: {
      lat: 28.5684,
      lng: 77.2435,
      address: "Feroze Gandhi Rd, Lajpat Nagar III, New Delhi, Delhi 110024"
    },
    imageUrl: "https://images.unsplash.com/photo-1508873535684-277a3cbcc4e8?auto=format&fit=crop&w=800&q=80",
    status: "Verified",
    upvotes: ["user_d1", "user_d2", "user_d3", "user_d4", "user_d5", "user_d6"],
    reportedBy: "seed_delhi_1",
    reportedByName: "Rohan Khanna",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Rohan",
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    points: 25,
    aiAnalysis: {
      visualRecognition: "Heavy volume of water escaping from below paved sidewalk tiles, creating wide pools of clean water across the road.",
      category: "Water Leakage",
      severity: "High",
      title: "Major main line pipeline leakage causing street flooding in Lajpat Nagar",
      impactAssessment: {
        peopleAffected: 3000,
        publicSafetyRisk: "Medium",
        urgencyScore: 9
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 0,
        recurringNotes: "Older cast iron pipelines in this sector are highly prone to pressure-induced cracking."
      },
      predictionInsights: {
        recurrenceProbability: "High",
        timelineWeeks: 4,
        hotspotDetected: false
      },
      authorityLetter: "To,\nThe Executive Engineer,\nDelhi Jal Board (DJB),\nLajpat Nagar Division, New Delhi.\n\nSubject: Severe Drinking Water Pipeline Rupture in Lajpat Nagar III\n\nDear Sir/Madam,\n\nWe bring to your notice a severe drinking water pipe rupture on Feroze Gandhi Road. Clean treated water is being wasted continuously. We request immediate plugging of the line.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Sub-surface pipeline crack causing dampness and waterlogging on Connaught Place Circle",
    description: "Persistent water seepage is coming out of the ground near Outer Circle Block G. The road surface remains permanently wet and slippery, leading to slippery pedestrian conditions.",
    category: "Water Leakage",
    severity: "Medium",
    location: {
      lat: 28.6304,
      lng: 77.2201,
      address: "G-Block, Connaught Circus, Connaught Place, New Delhi, Delhi 110001"
    },
    imageUrl: "https://images.unsplash.com/photo-1519692938351-e613f875a6c9?auto=format&fit=crop&w=800&q=80",
    status: "Resolved",
    upvotes: ["user_d1", "user_d2", "user_d3", "user_d4", "user_d5", "user_d6", "user_d7"],
    reportedBy: "seed_delhi_2",
    reportedByName: "Meera Joshi",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Meera",
    createdAt: Date.now() - 12 * 24 * 60 * 60 * 1000,
    points: 50,
    aiAnalysis: {
      visualRecognition: "Continuous moderate water flow emerging from cracks in the concrete kerb of Connaught Place Outer Circle.",
      category: "Water Leakage",
      severity: "Medium",
      title: "Sub-surface pipeline crack causing dampness and waterlogging on Connaught Place Circle",
      impactAssessment: {
        peopleAffected: 1200,
        publicSafetyRisk: "Low",
        urgencyScore: 6
      },
      locationIntelligence: {
        duplicateFound: true,
        duplicateCount: 1,
        previousIssuesNearby: 2,
        recurringNotes: "Frequent utility digging in Connaught Place often causes minor damages to distribution networks."
      },
      predictionInsights: {
        recurrenceProbability: "Low",
        timelineWeeks: 8,
        hotspotDetected: false
      },
      authorityLetter: "To,\nThe Executive Engineer (Water Supply),\nNew Delhi Municipal Council (NDMC),\nPalika Kendra, New Delhi.\n\nSubject: Persistent Water Seepage near Connaught Place Outer Circle Block G\n\nDear Sir/Madam,\n\nWe request your department to inspect and seal the water pipeline leak at Connaught Place G-Block to stop continuous street wetness and minor pooling.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Broken streetlight array making Rashbehari Avenue crossing dark and unsafe",
    description: "Three consecutive streetlights are fully non-functional near the metro station exit. The crosswalk is extremely dark, creating a severe safety risk for evening commuters and pedestrians.",
    category: "Broken Streetlight",
    severity: "High",
    location: {
      lat: 22.5182,
      lng: 88.3541,
      address: "Rash Behari Ave, Kalighat, Kolkata, West Bengal 700026"
    },
    imageUrl: "https://images.unsplash.com/photo-1517059224940-d4af9eec41b7?auto=format&fit=crop&w=800&q=80",
    status: "Reported",
    upvotes: ["user_k1", "user_k2", "user_k3"],
    reportedBy: "seed_kolkata_1",
    reportedByName: "Sourav Das",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Sourav",
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    points: 10,
    aiAnalysis: {
      visualRecognition: "Series of unlit LED streetlight posts along a high-density urban avenue at night.",
      category: "Broken Streetlight",
      severity: "High",
      title: "Broken streetlight array making Rashbehari Avenue crossing dark and unsafe",
      impactAssessment: {
        peopleAffected: 2200,
        publicSafetyRisk: "High",
        urgencyScore: 8
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 1,
        recurringNotes: "No other outages currently reported on Rashbehari Avenue."
      },
      predictionInsights: {
        recurrenceProbability: "Medium",
        timelineWeeks: 2,
        hotspotDetected: false
      },
      authorityLetter: "To,\nThe Director General (Lighting),\nKolkata Municipal Corporation (KMC),\nKolkata, West Bengal.\n\nSubject: Non-functional Streetlights on Rashbehari Avenue, Kalighat\n\nDear Sir/Madam,\n\nI am reporting a fully inactive streetlight array on Rashbehari Avenue near the Kalighat metro station. The entire crosswalk is in darkness. We request immediate replacement of bulbs.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Flickering and damaged streetlight poles on Salt Lake Sector V Ring Road",
    description: "Streetlight poles near the IT park entrance are severely damaged and flickering continuously. It causes severe visual distraction and leaves critical blind spots on the curve.",
    category: "Broken Streetlight",
    severity: "Medium",
    location: {
      lat: 22.5726,
      lng: 88.4350,
      address: "EP Block, Sector V, Bidhannagar, Kolkata, West Bengal 700091"
    },
    imageUrl: "https://images.unsplash.com/photo-1509023464722-18d996393ca8?auto=format&fit=crop&w=800&q=80",
    status: "Verified",
    upvotes: ["user_k1", "user_k2", "user_k3", "user_k4", "user_k5", "user_k6"],
    reportedBy: "seed_kolkata_2",
    reportedByName: "Rimpa Bose",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Rimpa",
    createdAt: Date.now() - 6 * 24 * 60 * 60 * 1000,
    points: 25,
    aiAnalysis: {
      visualRecognition: "Streetlight poles with loose electrical wiring covers and flickering metal-halide lamps near commercial offices.",
      category: "Broken Streetlight",
      severity: "Medium",
      title: "Flickering and damaged streetlight poles on Salt Lake Sector V Ring Road",
      impactAssessment: {
        peopleAffected: 3500,
        publicSafetyRisk: "Medium",
        urgencyScore: 6
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 3,
        recurringNotes: "Frequent heavy thunderstorms in this area often trigger short circuits in older electrical panels."
      },
      predictionInsights: {
        recurrenceProbability: "High",
        timelineWeeks: 3,
        hotspotDetected: true
      },
      authorityLetter: "To,\nThe Executive Engineer (Electrical),\nNabadiganta Industrial Township Authority (NDITA),\nSalt Lake, Kolkata.\n\nSubject: Request to Fix Flickering Streetlight Poles at Sector V IT Park Entrance\n\nDear Sir/Madam,\n\nWe request your electrical engineering division to repair the damaged streetlight pole and fix flickering lamps on the main sector ring road.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Overflowing commercial garbage dump on Commercial Street corner",
    description: "A huge, overflowing garbage container is left uncollected on Commercial Street. Stray animals are scattering the waste everywhere, creating an unbearable stench and public health hazard.",
    category: "Waste Management",
    severity: "High",
    location: {
      lat: 12.9818,
      lng: 77.6081,
      address: "Commercial St, Tasker Town, Shivaji Nagar, Bengaluru, Karnataka 560001"
    },
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80",
    status: "Reported",
    upvotes: ["user_b1", "user_b2"],
    reportedBy: "seed_bengaluru_1",
    reportedByName: "Vikram Naidu",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Vikram",
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    points: 10,
    aiAnalysis: {
      visualRecognition: "Large municipal garbage bin filled to capacity with bags of mixed waste spilling onto the road surface.",
      category: "Waste Management",
      severity: "High",
      title: "Overflowing commercial garbage dump on Commercial Street corner",
      impactAssessment: {
        peopleAffected: 4000,
        publicSafetyRisk: "High",
        urgencyScore: 8
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 5,
        recurringNotes: "This commercial hub generates high volumes of packaging waste and requires daily collection cycles."
      },
      predictionInsights: {
        recurrenceProbability: "High",
        timelineWeeks: 1,
        hotspotDetected: true
      },
      authorityLetter: "To,\nThe Assistant Commissioner (SWM),\nBruhat Bengaluru Mahanagara Palike (BBMP) - East Zone, Bengaluru.\n\nSubject: Clear Overflowing Garbage Container on Commercial Street\n\nDear Sir/Madam,\n\nI am reporting a heavily overflowing commercial trash container on Commercial Street. Stray dogs are scattering waste across the road. Please empty the container immediately.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Illegal plastic dumping and industrial debris on outer Ring Road Marathahalli",
    description: "Unscrupulous commercial trucks have dumped large loads of plastic packing materials and industrial concrete debris on the service road near Marathahalli bridge. It blocks pedestrian movement completely.",
    category: "Waste Management",
    severity: "High",
    location: {
      lat: 12.9562,
      lng: 77.7011,
      address: "Outer Ring Rd, Marathahalli, Bengaluru, Karnataka 560037"
    },
    imageUrl: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80",
    status: "Resolved",
    upvotes: ["user_b1", "user_b2", "user_b3", "user_b4", "user_b5", "user_b6", "user_b7", "user_b8"],
    reportedBy: "seed_bengaluru_2",
    reportedByName: "Deepa Rao",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Deepa",
    createdAt: Date.now() - 15 * 24 * 60 * 60 * 1000,
    points: 50,
    aiAnalysis: {
      visualRecognition: "Heaps of demolition debris, plastic sheets, and packing strips discarded on a dirt pathway alongside a main highway service road.",
      category: "Waste Management",
      severity: "High",
      title: "Illegal plastic dumping and industrial debris on outer Ring Road Marathahalli",
      impactAssessment: {
        peopleAffected: 1500,
        publicSafetyRisk: "Medium",
        urgencyScore: 7
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 2,
        recurringNotes: "Lack of active CCTV cameras on this service road corner enables midnight commercial dumping."
      },
      predictionInsights: {
        recurrenceProbability: "High",
        timelineWeeks: 2,
        hotspotDetected: true
      },
      authorityLetter: "To,\nThe Ward Engineer, Marathahalli Sub-division,\nBruhat Bengaluru Mahanagara Palike (BBMP), Bengaluru.\n\nSubject: Removal of Illegally Dumped Debris on Outer Ring Road Service Path\n\nDear Sir/Madam,\n\nWe request your waste management team to clear the industrial concrete debris and plastic packaging dumped illegally on the service road. Pedestrians cannot walk safely.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Collapsed iron safety railings along Marina Beach Promenade",
    description: "The steel safety barrier separating the pedestrian promenade from the sandy shore has rusted and collapsed near the Gandhi Statue. High danger of children falling over onto the steep drop-off.",
    category: "Public Property Damage",
    severity: "High",
    location: {
      lat: 13.0418,
      lng: 80.2825,
      address: "Marina Beach Promenade, Triplicane, Chennai, Tamil Nadu 600005"
    },
    imageUrl: "https://images.unsplash.com/photo-1602491453631-e2a5ad90a131?auto=format&fit=crop&w=800&q=80",
    status: "Verified",
    upvotes: ["user_c1", "user_c2", "user_c3", "user_c4", "user_c5"],
    reportedBy: "seed_chennai_1",
    reportedByName: "Karthik Raja",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Karthik",
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    points: 25,
    aiAnalysis: {
      visualRecognition: "Rusted, fractured steel horizontal pipes of safety railings lying on the beach sand with sharp edges exposed.",
      category: "Public Property Damage",
      severity: "High",
      title: "Collapsed iron safety railings along Marina Beach Promenade",
      impactAssessment: {
        peopleAffected: 5000,
        publicSafetyRisk: "High",
        urgencyScore: 8
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 1,
        recurringNotes: "Saline air accelerates metal corrosion rapidly. Marine-grade galvanized steel is required."
      },
      predictionInsights: {
        recurrenceProbability: "Medium",
        timelineWeeks: 12,
        hotspotDetected: false
      },
      authorityLetter: "To,\nThe Commissioner,\nGreater Chennai Corporation (GCC),\nRipon Building, Chennai, Tamil Nadu.\n\nSubject: Collapse of Steel Safety Barrier near Gandhi Statue on Marina Beach Promenade\n\nDear Sir/Madam,\n\nWe hereby bring to your notice that the safety steel barrier separating the pedestrian promenade has rusted and collapsed near Gandhi Statue. Please repair it to prevent accidents.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  },
  {
    title: "Vandalized bus shelter seating and shattered glass pane at T-Nagar Depot",
    description: "The public bus stop shelter near the main depot has had its metal seats bent and the glass display panels completely shattered. Commuters, including senior citizens, have no place to sit or shade from sun/rain.",
    category: "Public Property Damage",
    severity: "Medium",
    location: {
      lat: 13.0318,
      lng: 80.2314,
      address: "Sir Theagaraya Rd, Pondy Bazaar, T. Nagar, Chennai, Tamil Nadu 600017"
    },
    imageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80",
    status: "Reported",
    upvotes: ["user_c1", "user_c2", "user_c3"],
    reportedBy: "seed_chennai_2",
    reportedByName: "Shalini Selvam",
    reportedByPhoto: "https://api.dicebear.com/7.x/adventurer/svg?seed=Shalini",
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    points: 10,
    aiAnalysis: {
      visualRecognition: "Shattered glass fragments on the concrete pavement of a modern steel-framed public transit bus passenger shelter.",
      category: "Public Property Damage",
      severity: "Medium",
      title: "Vandalized bus shelter seating and shattered glass pane at T-Nagar Depot",
      impactAssessment: {
        peopleAffected: 2800,
        publicSafetyRisk: "Medium",
        urgencyScore: 6
      },
      locationIntelligence: {
        duplicateFound: false,
        duplicateCount: 0,
        previousIssuesNearby: 0,
        recurringNotes: "First reported incident of deliberate vandalism at this premium shelter."
      },
      predictionInsights: {
        recurrenceProbability: "Low",
        timelineWeeks: 24,
        hotspotDetected: false
      },
      authorityLetter: "To,\nThe Managing Director,\nMetropolitan Transport Corporation (MTC) Chennai Ltd,\nChennai, Tamil Nadu.\n\nSubject: Repair of Shattered Glass and Bent Seats at T-Nagar Bus Shelter\n\nDear Sir/Madam,\n\nWe request the transit engineering cell to replace the damaged seating and clear glass shards from the Sir Theagaraya Road bus shelter.\n\nThank you.\n\nYours faithfully,\nCommunity Hero Citizen Network"
    }
  }
];

// Seed initial users for leaderboard
const SEED_USERS: UserProfile[] = [
  {
    id: "seed_user_1",
    name: "Rajesh Kumar",
    email: "rajesh.kumar@gmail.com",
    photoURL: "https://api.dicebear.com/7.x/adventurer/svg?seed=Rajesh",
    points: 135,
    badges: ["First Reporter", "Verified Citizen", "Community Champion", "City Hero"],
    totalReports: 12,
    joinedAt: Date.now() - 30 * 24 * 60 * 60 * 1000
  },
  {
    id: "seed_user_2",
    name: "Ananya Sharma",
    email: "ananya.sharma@gmail.com",
    photoURL: "https://api.dicebear.com/7.x/adventurer/svg?seed=Ananya",
    points: 85,
    badges: ["First Reporter", "Verified Citizen", "City Hero"],
    totalReports: 7,
    joinedAt: Date.now() - 25 * 24 * 60 * 60 * 1000
  },
  {
    id: "seed_user_3",
    name: "Siddharth Sen",
    email: "siddharth.sen@gmail.com",
    photoURL: "https://api.dicebear.com/7.x/adventurer/svg?seed=Siddharth",
    points: 40,
    badges: ["First Reporter"],
    totalReports: 3,
    joinedAt: Date.now() - 15 * 24 * 60 * 60 * 1000
  }
];

// Helper to seed database if it has fewer than 5 documents
export async function seedDatabaseIfEmpty() {
  let needsSeeding = false;
  try {
    const doc1 = await getDoc(doc(issuesCol, 'seed_issue_1'));
    const doc10 = await getDoc(doc(issuesCol, 'seed_issue_10'));
    if (!doc1.exists() || !doc10.exists()) {
      needsSeeding = true;
    }
  } catch (error) {
    console.warn("Error checking seed documents existence, falling back to document count:", error);
    needsSeeding = true;
  }

  if (!needsSeeding) {
    // Already has our seeded issues, skip full seeding but ensure all seed issues have correct, highly relevant photos and are marked verified
    try {
      for (let i = 0; i < SEED_ISSUES.length; i++) {
        const issueId = `seed_issue_${i + 1}`;
        const docRef = doc(issuesCol, issueId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          const targetImageUrl = SEED_ISSUES[i].imageUrl;
          if (data.imageUrl !== targetImageUrl || !data.imageVerified) {
            await updateDoc(docRef, {
              imageUrl: targetImageUrl,
              imageVerified: true
            });
            console.log(`Successfully updated ${issueId} with correct high-quality photo and verified flag.`);
          }
        }
      }
    } catch (err) {
      console.warn("Could not check or update seed issues images in Firestore:", err);
    }
    return; // Already has our seeded issues, skip seeding
  }

  console.log("Seeding or completing 10 realistic Indian civic issues...");

  const batch = writeBatch(db);

  // Seed users
  for (const u of SEED_USERS) {
    const uDoc = doc(usersCol, u.id);
    batch.set(uDoc, u);
  }

  // Seed issues
  for (let i = 0; i < SEED_ISSUES.length; i++) {
    const issueRef = doc(issuesCol, `seed_issue_${i + 1}`);
    batch.set(issueRef, {
      id: `seed_issue_${i + 1}`,
      ...SEED_ISSUES[i],
      imageVerified: true
    });
  }

  // Maintain the test_connection document for backwards compatibility if needed
  try {
    const testDoc = doc(issuesCol, 'test_connection');
    batch.set(testDoc, { seeded: true });
  } catch (e) {
    console.warn("Failed to schedule test_connection in batch:", e);
  }

  try {
    await batch.commit();
    console.log("Firebase Database seeded successfully with 10 Indian civic issues!");
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

// Global set to keep track of active image retrieval/verification processes to prevent duplicates
const verificationInProgress = new Set<string>();

// Sequential verification queue for the client to strictly stay under free tier rate limits (5 requests/minute)
const verificationQueue: string[] = [];
let isProcessingQueue = false;

async function processVerificationQueue() {
  if (isProcessingQueue || verificationQueue.length === 0) {
    return;
  }
  isProcessingQueue = true;

  while (verificationQueue.length > 0) {
    const issueId = verificationQueue.shift();
    if (!issueId) continue;

    try {
      // Retrieve the latest issue state directly from Firestore before triggering verification
      const issueDocRef = doc(db, 'issues', issueId);
      const issueSnap = await getDoc(issueDocRef);
      if (issueSnap.exists()) {
        const issueData = issueSnap.data();
        // Only run verification if the issue is still unverified and we aren't currently verifying it
        if (!issueData.imageVerified && !verificationInProgress.has(issueId)) {
          const issueObj = { id: issueSnap.id, ...issueData } as CivicIssue;
          await verifyIssueImageIfNeeded(issueObj);
          
          // Introduce a strict cool-down delay of 15 seconds after verifying one issue
          // to space out Gemini requests and prevent hitting the 5 RPM Free Tier rate limit.
          console.log(`[Rate Limit Guard] Sleeping for 15s to respect the Gemini free-tier rate limits...`);
          await new Promise((resolve) => setTimeout(resolve, 15000));
        }
      }
    } catch (err) {
      console.error(`[Rate Limit Guard] Error processing queue item ${issueId}:`, err);
    }
  }

  isProcessingQueue = false;
}

export function queueIssueForVerification(issueId: string) {
  if (!verificationQueue.includes(issueId) && !verificationInProgress.has(issueId)) {
    verificationQueue.push(issueId);
    processVerificationQueue();
  }
}

export async function verifyIssueImageIfNeeded(issue: CivicIssue) {
  // If already verified or currently in progress, skip
  if (issue.imageVerified || verificationInProgress.has(issue.id)) {
    return;
  }

  // Prevent duplicate runs
  verificationInProgress.add(issue.id);

  try {
    console.log(`[AI Image Retrieval] Triggering search-and-verify pipeline for issue: "${issue.title}" (ID: ${issue.id})`);
    
    const response = await fetch('/api/get-verified-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: issue.title,
        description: issue.description,
        category: issue.category
      })
    });

    if (!response.ok) {
      throw new Error(`Server returned status: ${response.status}`);
    }

    const result = await response.json();
    if (result && result.verifiedImageUrl) {
      console.log(`[AI Image Retrieval] Successfully retrieved verified image for "${issue.title}": ${result.verifiedImageUrl}`);
      
      const issueDocRef = doc(db, 'issues', issue.id);
      await updateDoc(issueDocRef, {
        imageUrl: result.verifiedImageUrl,
        imageVerified: true
      });
    } else {
      console.warn(`[AI Image Retrieval] Failed to get verified image for "${issue.title}"`);
    }
  } catch (error) {
    console.error(`[AI Image Retrieval] Error verifying image for issue ${issue.id}:`, error);
  } finally {
    verificationInProgress.delete(issue.id);
  }
}

// 1. Listen to all issues in real-time
export function listenIssues(callback: (issues: CivicIssue[]) => void) {
  // Seed database silently on background first
  seedDatabaseIfEmpty();

  const q = query(issuesCol, orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const issues: CivicIssue[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      if (doc.id !== 'test_connection') {
        const issue = { id: doc.id, ...data } as CivicIssue;
        issues.push(issue);
        
        // Push to sequential queue for verification instead of running immediately in parallel
        if (!issue.imageVerified) {
          queueIssueForVerification(issue.id);
        }
      }
    });
    callback(issues);
  }, (error) => {
    console.error("Error listening to issues:", error);
    handleFirestoreError(error, OperationType.LIST, 'issues');
  });
}

// 2. Listen to leaderboard (users by points)
export function listenLeaderboard(callback: (users: UserProfile[]) => void) {
  const q = query(usersCol, orderBy('points', 'desc'), limit(20));
  return onSnapshot(q, (snapshot) => {
    const users: UserProfile[] = [];
    snapshot.forEach((doc) => {
      users.push(doc.data() as UserProfile);
    });
    callback(users);
  }, (error) => {
    console.error("Error listening to leaderboard:", error);
    handleFirestoreError(error, OperationType.LIST, 'users');
  });
}

// 3. Listen to single user's profile
export function listenUserProfile(userId: string, callback: (profile: UserProfile | null) => void) {
  const userDoc = doc(usersCol, userId);
  return onSnapshot(userDoc, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as UserProfile);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error(`Error listening to profile ${userId}:`, error);
    handleFirestoreError(error, OperationType.GET, `users/${userId}`);
  });
}

// 4. Create or sync user profile on login
export async function syncUserProfile(user: { uid: string; displayName: string | null; email: string | null; photoURL: string | null }) {
  const userDocRef = doc(usersCol, user.uid);
  let docSnap;
  try {
    docSnap = await getDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    throw error;
  }

  if (!docSnap.exists()) {
    const newProfile: UserProfile = {
      id: user.uid,
      name: user.displayName || 'Anonymous Hero',
      email: user.email || '',
      photoURL: user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`,
      points: 0,
      badges: [],
      totalReports: 0,
      joinedAt: Date.now()
    };
    try {
      await setDoc(userDocRef, newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
      throw error;
    }
    return newProfile;
  }
  return docSnap.data() as UserProfile;
}

// 5. Submit a new Civic Issue
export async function submitCivicIssue(
  userId: string,
  userName: string,
  userPhoto: string,
  issueData: {
    title: string;
    description: string;
    category: CivicIssue['category'];
    severity: CivicIssue['severity'];
    location: CivicIssue['location'];
    imageUrl: string;
    aiAnalysis: CivicMindAnalysis;
    imageVerified?: boolean;
  }
) {
  const newIssueId = `issue_${Date.now()}`;
  const issueDocRef = doc(issuesCol, newIssueId);
  const userDocRef = doc(usersCol, userId);

  const newIssue: CivicIssue = {
    id: newIssueId,
    title: issueData.title,
    description: issueData.description || `Civic issue reported under category ${issueData.category}`,
    category: issueData.category,
    severity: issueData.severity,
    location: issueData.location,
    imageUrl: issueData.imageUrl,
    status: 'Reported',
    upvotes: [],
    reportedBy: userId,
    reportedByName: userName,
    reportedByPhoto: userPhoto,
    createdAt: Date.now(),
    points: 10,
    aiAnalysis: issueData.aiAnalysis,
    imageVerified: issueData.imageVerified || false
  };

  // Perform a transaction to write issue and update user points and badges
  const batch = writeBatch(db);
  batch.set(issueDocRef, newIssue);

  // Update user statistics
  let userSnap;
  try {
    userSnap = await getDoc(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    throw error;
  }

  if (userSnap.exists()) {
    const profile = userSnap.data() as UserProfile;
    const updatedReports = profile.totalReports + 1;
    const updatedPoints = profile.points + 10;
    const badges = [...profile.badges];

    // Award badges based on milestones
    if (updatedReports === 1 && !badges.includes('First Reporter')) {
      badges.push('First Reporter');
    }
    if (updatedPoints >= 50 && !badges.includes('City Hero')) {
      badges.push('City Hero');
    }

    batch.update(userDocRef, {
      totalReports: increment(1),
      points: increment(10),
      badges: badges
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `issues/${newIssueId}`);
    throw error;
  }
  return newIssueId;
}

// 6. Upvote an issue with gamification (5 upvotes auto-promotes status to "Verified")
export async function upvoteCivicIssue(issueId: string, userId: string) {
  const issueDocRef = doc(issuesCol, issueId);
  let issueSnap;
  try {
    issueSnap = await getDoc(issueDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `issues/${issueId}`);
    throw error;
  }

  if (!issueSnap.exists()) throw new Error("Issue does not exist");
  const issue = issueSnap.data() as CivicIssue;

  if (issue.upvotes.includes(userId)) {
    // User already upvoted, remove their upvote (toggle)
    const batch = writeBatch(db);
    batch.update(issueDocRef, {
      upvotes: arrayRemove(userId)
    });
    // Remove upvote points (-2) from upvoter
    const upvoterDocRef = doc(usersCol, userId);
    batch.update(upvoterDocRef, {
      points: increment(-2)
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `issues/${issueId}`);
      throw error;
    }
    return false;
  }

  // Add upvote
  const batch = writeBatch(db);
  const newUpvotes = [...issue.upvotes, userId];
  let newStatus = issue.status;

  // Gamification threshold: 5 upvotes makes it "Verified"
  let reporterPointsBonus = 0;
  if (newUpvotes.length >= 5 && issue.status === 'Reported') {
    newStatus = 'Verified';
    reporterPointsBonus = 15; // +15 bonus points to reporter when issue is verified
  }

  batch.update(issueDocRef, {
    upvotes: arrayUnion(userId),
    status: newStatus
  });

  // Give upvoter +2 points
  const upvoterDocRef = doc(usersCol, userId);
  batch.update(upvoterDocRef, {
    points: increment(2)
  });

  // Give reporter +15 points bonus if verified
  if (reporterPointsBonus > 0 && issue.reportedBy) {
    const reporterDocRef = doc(usersCol, issue.reportedBy);
    batch.update(reporterDocRef, {
      points: increment(reporterPointsBonus)
    });

    // Also check if reporter qualifies for "Verified Citizen" badge
    let reporterSnap;
    try {
      reporterSnap = await getDoc(reporterDocRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${issue.reportedBy}`);
      throw error;
    }

    if (reporterSnap.exists()) {
      const repProfile = reporterSnap.data() as UserProfile;
      const currentBadges = [...repProfile.badges];
      if (!currentBadges.includes('Verified Citizen') && repProfile.points + reporterPointsBonus >= 100) {
        currentBadges.push('Verified Citizen');
        batch.update(reporterDocRef, {
          badges: currentBadges
        });
      }
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `issues/${issueId}`);
    throw error;
  }
  return true;
}

// 7. Resolve an issue (Admin/Citizen Resolver - adds 25 points to reporter)
export async function resolveCivicIssue(issueId: string) {
  const issueDocRef = doc(issuesCol, issueId);
  let issueSnap;
  try {
    issueSnap = await getDoc(issueDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `issues/${issueId}`);
    throw error;
  }

  if (!issueSnap.exists()) throw new Error("Issue does not exist");
  const issue = issueSnap.data() as CivicIssue;

  if (issue.status === 'Resolved') return;

  const batch = writeBatch(db);
  batch.update(issueDocRef, {
    status: 'Resolved'
  });

  // Reporter gets +25 points bonus
  if (issue.reportedBy) {
    const reporterDocRef = doc(usersCol, issue.reportedBy);
    batch.update(reporterDocRef, {
      points: increment(25)
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `issues/${issueId}`);
    throw error;
  }
}

// 8. Add comment to a specific issue
export async function addCommentToIssue(
  issueId: string,
  userId: string,
  userName: string,
  userPhoto: string,
  content: string
): Promise<IssueComment> {
  const commentsCol = collection(db, 'issues', issueId, 'comments');
  const newCommentId = `comment_${Date.now()}`;
  const commentDocRef = doc(commentsCol, newCommentId);

  const comment: IssueComment = {
    id: newCommentId,
    issueId,
    userId,
    userName,
    userPhoto,
    content,
    createdAt: Date.now()
  };

  try {
    await setDoc(commentDocRef, comment);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `issues/${issueId}/comments/${newCommentId}`);
    throw error;
  }
  return comment;
}

// 9. Listen to all comments for a specific issue
export function listenToIssueComments(issueId: string, callback: (comments: IssueComment[]) => void) {
  const commentsCol = collection(db, 'issues', issueId, 'comments');
  const q = query(commentsCol, orderBy('createdAt', 'asc'));
  return onSnapshot(q, (snapshot) => {
    const comments: IssueComment[] = [];
    snapshot.forEach((doc) => {
      comments.push(doc.data() as IssueComment);
    });
    callback(comments);
  }, (error) => {
    console.error(`Error listening to comments for issue ${issueId}:`, error);
    handleFirestoreError(error, OperationType.LIST, `issues/${issueId}/comments`);
  });
}

