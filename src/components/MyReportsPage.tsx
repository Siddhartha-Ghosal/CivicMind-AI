import { AlertTriangle, Clock, ShieldCheck, CheckCircle, Award, LayoutGrid, Calendar, ChevronRight, ImageOff } from 'lucide-react';
import { CivicIssue, UserProfile, BadgeType } from '../types';

interface MyReportsPageProps {
  userProfile: UserProfile;
  issues: CivicIssue[];
  setCurrentTab: (tab: string) => void;
  setSelectedIssueId: (id: string | null) => void;
}

const BADGES_MAP: Record<BadgeType, { icon: string; name: string; color: string; desc: string }> = {
  'First Reporter': {
    icon: '🏅',
    name: 'First Reporter',
    color: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
    desc: 'Awarded for filing your first civic issue.'
  },
  'Verified Citizen': {
    icon: '🛡️',
    name: 'Verified Citizen',
    color: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
    desc: 'Filer of 10+ verified issues.'
  },
  'Community Champion': {
    icon: '🌟',
    name: 'Community Champion',
    color: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    desc: 'Reached top-3 rankings on leaderboard.'
  },
  'Quick Reporter': {
    icon: '⚡',
    name: 'Quick Reporter',
    color: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    desc: 'Filing within 1 hour of setup.'
  },
  'City Hero': {
    icon: '🏆',
    name: 'City Hero',
    color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    desc: 'Crossed 50+ points milestones.'
  }
};

export default function MyReportsPage({ 
  userProfile, 
  issues, 
  setCurrentTab, 
  setSelectedIssueId 
}: MyReportsPageProps) {

  // Filter issues by logged-in user ID
  const myIssues = issues.filter(i => i.reportedBy === userProfile.id);

  const getStatusLabelColor = (status: CivicIssue['status']) => {
    switch (status) {
      case 'Reported': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Verified': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'In Progress': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'Resolved': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div id="my-reports-view" className="max-w-4xl mx-auto px-4 py-12 text-slate-100 space-y-10 animate-fadeIn">
      
      {/* 1. PROFILE HEADER PANEL */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center md:justify-between gap-6">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-[#F97316]/5 rounded-full blur-[60px]" />
        
        <div className="flex flex-col md:flex-row items-center gap-5 text-center md:text-left min-w-0">
          <img 
            src={userProfile.photoURL} 
            alt={userProfile.name} 
            className="h-20 w-20 rounded-full border-2 border-[#F97316]/40 object-cover shrink-0 shadow-lg shadow-orange-500/10"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <h1 className="font-sans font-black text-2xl text-white tracking-tight leading-none">{userProfile.name}</h1>
            <p className="text-xs font-mono text-slate-500 mt-1.5">{userProfile.email}</p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-3">
              <span className="text-[10px] font-mono font-bold bg-[#0B1222] text-slate-400 border border-slate-800 px-2.5 py-1 rounded-full">
                Joined {new Date(userProfile.joinedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>

        {/* Big metrics cards */}
        <div className="flex items-center gap-6 divide-x divide-slate-800 shrink-0 font-mono">
          <div className="text-center px-4 first:pl-0">
            <p className="text-2xl font-black text-[#F97316]">{userProfile.points}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Points</p>
          </div>
          <div className="text-center px-4">
            <p className="text-2xl font-black text-white">{myIssues.length}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Filings</p>
          </div>
          <div className="text-center px-4">
            <p className="text-2xl font-black text-purple-400">{userProfile.badges.length}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Badges</p>
          </div>
        </div>
      </div>

      {/* 2. BADGES CABINET */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-2">
          <Award className="h-5 w-5 text-[#F97316]" />
          <span className="font-sans font-black text-base text-slate-200">Your Badges Shelf</span>
        </div>

        {userProfile.badges.length === 0 ? (
          <div className="bg-[#0B1222] border border-slate-800 p-6 rounded-2xl text-center text-slate-500 text-xs leading-normal">
            No badges unlocked yet. Submit your first complaint report to unlock the <span className="text-orange-400 font-bold">🏅 First Reporter</span> badge!
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {userProfile.badges.map((badgeType) => {
              const badge = BADGES_MAP[badgeType];
              if (!badge) return null;
              return (
                <div 
                  key={badgeType} 
                  className={`border rounded-2xl p-4 flex flex-col items-center justify-center text-center transition-transform hover:scale-[1.02] shadow-sm ${badge.color}`}
                >
                  <span className="text-4xl mb-2">{badge.icon}</span>
                  <h3 className="font-sans font-bold text-xs text-slate-200">{badge.name}</h3>
                  <p className="text-[9px] text-slate-500 font-sans mt-1 leading-normal max-w-[120px]">{badge.desc}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. SUBMITTED FILINGS DIRECTORY */}
      <div className="space-y-4">
        <h2 className="font-sans font-black text-xl text-white tracking-tight flex items-center space-x-2">
          <LayoutGrid className="h-5 w-5 text-[#F97316]" />
          <span>Your Filed Petitions ({myIssues.length})</span>
        </h2>

        {myIssues.length === 0 ? (
          <div className="bg-[#1E293B]/30 border border-slate-800 rounded-3xl p-16 text-center">
            <AlertTriangle className="h-10 w-10 text-slate-600 mx-auto mb-4" />
            <p className="font-sans font-bold text-slate-400 text-sm">No petitions filed yet.</p>
            <p className="text-xs text-slate-600 mt-1 max-w-xs mx-auto leading-relaxed">
              Whenever you upload a civic issue image and confirm submission, it will appear in your directory list here!
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {myIssues.map((issue) => (
              <div 
                key={issue.id}
                onClick={() => {
                  setSelectedIssueId(issue.id);
                  setCurrentTab('issue-detail');
                }}
                className="bg-[#1E293B] border border-slate-800 hover:border-slate-700 rounded-3xl overflow-hidden cursor-pointer shadow-lg hover:scale-[1.01] transition-all duration-150 flex flex-col"
              >
                <div className="h-44 bg-slate-950 relative">
                  {issue.imageUrl === "No verified image available" ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500 p-4 text-center border-b border-slate-800">
                      <ImageOff className="h-8 w-8 text-slate-600 mb-1.5" />
                      <span className="text-xs font-sans font-medium text-slate-400">No verified image available</span>
                      <span className="text-[10px] font-mono text-slate-500 mt-0.5">Image did not pass relevance check</span>
                    </div>
                  ) : (
                    <img 
                      src={issue.imageUrl} 
                      alt={issue.title} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="absolute top-3 left-3 bg-red-500/10 backdrop-blur-md text-red-400 border border-red-500/20 px-2.5 py-1 rounded-full text-xs font-mono font-bold">
                    {issue.severity}
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${getStatusLabelColor(issue.status)} shadow-md backdrop-blur-md bg-opacity-70`}>
                      {issue.status}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <span className="text-[9px] font-mono text-orange-400 uppercase tracking-widest font-bold">{issue.category}</span>
                    <h3 className="font-sans font-bold text-base text-slate-200 line-clamp-2 leading-snug">{issue.title}</h3>
                  </div>

                  <div className="border-t border-slate-850/60 pt-4 mt-4 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <div className="flex items-center space-x-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      <span>{new Date(issue.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                    <span className="text-orange-400 font-bold bg-orange-500/10 border border-orange-500/10 px-2 py-0.5 rounded-md">
                      🛡️ +10 points
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
