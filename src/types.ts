export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface ImpactAssessment {
  peopleAffected: number;
  publicSafetyRisk: string; // 'Low' | 'Medium' | 'High' | 'Critical'
  urgencyScore: number; // 1 to 10
}

export interface LocationIntelligence {
  duplicateFound: boolean;
  duplicateCount: number;
  previousIssuesNearby: number;
  recurringNotes: string;
}

export interface PredictionInsights {
  recurrenceProbability: 'Low' | 'Medium' | 'High';
  timelineWeeks: number;
  hotspotDetected: boolean;
}

export interface CivicMindAnalysis {
  visualRecognition: string;
  category: 'Pothole' | 'Water Leakage' | 'Broken Streetlight' | 'Waste Management' | 'Public Property Damage' | 'Other';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  title: string;
  impactAssessment: ImpactAssessment;
  locationIntelligence: LocationIntelligence;
  predictionInsights: PredictionInsights;
  authorityLetter: string;
  imageVerified?: boolean;
}

export type IssueStatus = 'Reported' | 'Verified' | 'In Progress' | 'Resolved';

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: 'Pothole' | 'Water Leakage' | 'Broken Streetlight' | 'Waste Management' | 'Public Property Damage' | 'Other';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  location: Location;
  imageUrl: string;
  status: IssueStatus;
  upvotes: string[]; // User IDs who upvoted
  reportedBy: string; // User ID
  reportedByName: string;
  reportedByPhoto: string;
  createdAt: number;
  points: number;
  aiAnalysis: CivicMindAnalysis;
  imageVerified?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  points: number;
  badges: BadgeType[];
  totalReports: number;
  joinedAt: number;
}

export type BadgeType = 
  | 'First Reporter' 
  | 'Verified Citizen' 
  | 'Community Champion' 
  | 'Quick Reporter' 
  | 'City Hero';

export interface BadgeConfig {
  type: BadgeType;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export interface DashboardInsights {
  hotspots: {
    address: string;
    count: number;
    lat: number;
    lng: number;
  }[];
  trends: {
    category: string;
    count: number;
  }[];
  mostCommonIssue: string;
  predictedNextIssue: string;
  communityHealthScore: number;
  lastUpdated: number;
}

export interface IssueComment {
  id: string;
  issueId: string;
  userId: string;
  userName: string;
  userPhoto: string;
  content: string;
  createdAt: number;
}
