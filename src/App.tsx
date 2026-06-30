import { useState, useEffect } from 'react';
import { 
  Shield, AlertTriangle, CheckCircle, Info, LogIn, Award, 
  MapPin, X, Flame, Sparkles 
} from 'lucide-react';
import Navbar from './components/Navbar';
import LandingPage from './components/LandingPage';
import ReportPage from './components/ReportPage';
import LiveMapPage from './components/LiveMapPage';
import DashboardPage from './components/DashboardPage';
import LeaderboardPage from './components/LeaderboardPage';
import MyReportsPage from './components/MyReportsPage';
import IssueDetailPage from './components/IssueDetailPage';
import { CivicIssue, UserProfile } from './types';
import { listenIssues, listenLeaderboard, syncUserProfile } from './dbService';
import { auth, googleProvider } from './firebase';
import { signInWithPopup } from 'firebase/auth';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>('landing');
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  
  // Theme state for Dark & High-Contrast Light Mode
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, [theme]);
  
  // Real-time Database state
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [leaderboardUsers, setLeaderboardUsers] = useState<UserProfile[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Pre-selected coordinates if user clicks "Report Issue Here" on map
  const [preselectedCoords, setPreselectedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Light-weight custom Toast notification system
  const [toasts, setToasts] = useState<Toast[]>([]);

  const triggerToast = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // 1. Real-time Listeners Setup
  useEffect(() => {
    // Listen to Issues
    const unsubIssues = listenIssues((updatedIssues) => {
      setIssues(updatedIssues);
    });

    // Listen to Leaderboard rankings
    const unsubLeaderboard = listenLeaderboard((updatedUsers) => {
      setLeaderboardUsers(updatedUsers);
    });

    return () => {
      unsubIssues();
      unsubLeaderboard();
    };
  }, []);

  // Sync user profile points modifications / updates to notify the user via a Toast!
  useEffect(() => {
    if (userProfile) {
      // Create a small latch to check point increases
      const storedPoints = localStorage.getItem(`pts_${userProfile.id}`);
      if (storedPoints) {
        const diff = userProfile.points - parseInt(storedPoints);
        if (diff > 0) {
          triggerToast(`Congratulations! You earned +${diff} points! Total: ${userProfile.points} pts`, 'success');
        } else if (diff < 0) {
          triggerToast(`Points updated: ${userProfile.points} pts`, 'info');
        }
      }
      localStorage.setItem(`pts_${userProfile.id}`, userProfile.points.toString());
    }
  }, [userProfile?.points]);

  // Sync newly unlocked badges to notify user via a Toast!
  useEffect(() => {
    if (userProfile) {
      const storedBadgesJson = localStorage.getItem(`badges_${userProfile.id}`);
      const storedBadges: string[] = storedBadgesJson ? JSON.parse(storedBadgesJson) : [];
      
      if (userProfile.badges.length > storedBadges.length) {
        const newBadges = userProfile.badges.filter(b => !storedBadges.includes(b));
        newBadges.forEach(badge => {
          triggerToast(`🏆 ACHIEVEMENT UNLOCKED: You earned the "${badge}" badge!`, 'success');
        });
      }
      localStorage.setItem(`badges_${userProfile.id}`, JSON.stringify(userProfile.badges));
    }
  }, [userProfile?.badges]);

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const profile = await syncUserProfile({
          uid: result.user.uid,
          displayName: result.user.displayName,
          email: result.user.email,
          photoURL: result.user.photoURL
        });
        setUserProfile(profile);
        triggerToast(`Welcome back, ${profile.name}! Connected securely.`, 'success');
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      triggerToast("Failed to connect with Google. Please try again.", 'warning');
    }
  };

  // Find currently selected issue
  const currentSelectedIssue = issues.find(i => i.id === selectedIssueId);

  return (
    <div className={`min-h-screen ${theme === 'light' ? 'light' : ''} bg-[#0F172A] text-slate-200 flex flex-col font-sans select-none relative`}>
      {/* 1. Header Navbar */}
      <Navbar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        userProfile={userProfile}
        setUserProfile={setUserProfile}
        setSelectedIssueId={setSelectedIssueId}
        theme={theme}
        setTheme={setTheme}
      />

      {/* 2. Floating Toast Notification System */}
      <div className="fixed top-20 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div 
            key={toast.id}
            className={`p-4 rounded-2xl shadow-2xl border pointer-events-auto flex items-start space-x-3 animate-slideIn ${
              toast.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                : toast.type === 'warning'
                ? 'bg-red-500/10 border-red-500/30 text-red-400'
                : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle className="h-5 w-5 text-emerald-500" />}
              {toast.type === 'warning' && <AlertTriangle className="h-5 w-5 text-red-500" />}
              {toast.type === 'info' && <Info className="h-5 w-5 text-blue-500" />}
            </div>
            <div className="flex-1 text-xs font-semibold leading-relaxed font-sans">{toast.message}</div>
            <button 
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-slate-500 hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* 3. Main Body Tab Router Container */}
      <main className="flex-1 w-full">
        {currentTab === 'landing' && (
          <LandingPage 
            issues={issues} 
            setCurrentTab={setCurrentTab}
            setSelectedIssueId={setSelectedIssueId}
            onLogin={handleLogin}
            isLoggedIn={!!userProfile}
          />
        )}

        {currentTab === 'map' && (
          <LiveMapPage 
            issues={issues} 
            setCurrentTab={setCurrentTab}
            setSelectedIssueId={setSelectedIssueId}
            onSelectMapCoordinate={(coords) => setPreselectedCoords(coords)}
            theme={theme}
          />
        )}

        {currentTab === 'dashboard' && (
          <DashboardPage issues={issues} theme={theme} />
        )}

        {currentTab === 'leaderboard' && (
          <LeaderboardPage 
            leaderboardUsers={leaderboardUsers}
            currentUserId={userProfile?.id || null}
          />
        )}

        {currentTab === 'report' && userProfile && (
          <ReportPage 
            userId={userProfile.id}
            userName={userProfile.name}
            userPhoto={userProfile.photoURL}
            issues={issues}
            setCurrentTab={setCurrentTab}
            setSelectedIssueId={setSelectedIssueId}
            theme={theme}
          />
        )}

        {currentTab === 'my-reports' && userProfile && (
          <MyReportsPage 
            userProfile={userProfile}
            issues={issues}
            setCurrentTab={setCurrentTab}
            setSelectedIssueId={setSelectedIssueId}
          />
        )}

        {currentTab === 'issue-detail' && currentSelectedIssue && (
          <IssueDetailPage 
            issue={currentSelectedIssue}
            userId={userProfile?.id || null}
            userProfile={userProfile}
            onBack={() => {
              // Return back to previous context
              setCurrentTab('landing');
              setSelectedIssueId(null);
            }}
            onLogin={handleLogin}
          />
        )}
      </main>

      {/* Bottom Status Bar */}
      <footer className="h-10 bg-[#0B1222] border-t border-slate-800 flex items-center justify-between px-6 text-[10px] shrink-0 font-sans select-none z-[999]">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></span>
            <span className="text-slate-400">System Online: 12ms Latency</span>
          </div>
          <div className="text-slate-500 tracking-wider">|</div>
          <div className="text-slate-400">Connected: Bengaluru City Server #404</div>
        </div>
        <div className="flex items-center gap-4 text-slate-400 font-medium tracking-tight">
          <span>Real-time Sync Active</span>
          <span className="text-slate-700">•</span>
          <span>v2.5.0-CivicMind</span>
        </div>
      </footer>
    </div>
  );
}
