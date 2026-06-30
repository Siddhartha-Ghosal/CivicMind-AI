import { useState } from 'react';
import { 
  Award, Trophy, Shield, Zap, Sparkles, User, Medal, Star, ShieldAlert,
  ChevronRight, ArrowRight 
} from 'lucide-react';
import { UserProfile, BadgeType, BadgeConfig } from '../types';

interface LeaderboardPageProps {
  leaderboardUsers: UserProfile[];
  currentUserId: string | null;
}

const BADGES: BadgeConfig[] = [
  {
    type: 'First Reporter',
    name: 'First Reporter',
    description: 'First citizen to report an active civic issue in an area.',
    icon: '🏅',
    color: 'border-orange-500/20 bg-orange-500/5 text-orange-400'
  },
  {
    type: 'Verified Citizen',
    name: 'Verified Citizen',
    description: 'Maintained 10+ verified civic reports with active follow-ups.',
    icon: '🛡️',
    color: 'border-purple-500/20 bg-purple-500/5 text-purple-400'
  },
  {
    type: 'Community Champion',
    name: 'Community Champion',
    description: 'Secured a top-3 spot on the community leaderboard.',
    icon: '🌟',
    color: 'border-amber-500/20 bg-amber-500/5 text-amber-400'
  },
  {
    type: 'Quick Reporter',
    name: 'Quick Reporter',
    description: 'Successfully reported a civic issue within 1 hour of discovery.',
    icon: '⚡',
    color: 'border-blue-500/20 bg-blue-500/5 text-blue-400'
  },
  {
    type: 'City Hero',
    name: 'City Hero',
    description: 'Accumulated 50+ total community points.',
    icon: '🏆',
    color: 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400'
  }
];

export default function LeaderboardPage({ leaderboardUsers, currentUserId }: LeaderboardPageProps) {
  const [activeTab, setActiveTab] = useState<'all-time' | 'weekly'>('all-time');

  // Highlight or find current user's profile and rank
  const currentUserRankInfo = () => {
    if (!currentUserId) return null;
    const index = leaderboardUsers.findIndex(u => u.id === currentUserId);
    if (index === -1) return null;
    return {
      rank: index + 1,
      profile: leaderboardUsers[index]
    };
  };

  const myRank = currentUserRankInfo();

  return (
    <div id="leaderboard-view" className="max-w-5xl mx-auto px-4 py-12 text-slate-100 space-y-10 animate-fadeIn">
      
      {/* Title Header */}
      <div className="flex items-center space-x-3">
        <div className="bg-[#F97316]/10 border border-orange-500/30 p-2.5 rounded-2xl text-[#F97316]">
          <Trophy className="h-6 w-6 animate-pulse" />
        </div>
        <div>
          <h1 className="font-sans font-black text-3xl text-white tracking-tight">Leaderboard & Badges</h1>
          <p className="text-slate-400 text-sm">Empower, report, verify and climb the ranks of local civic heroes</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {/* LEFT 2 COLUMNS: Leaderboard Rankings List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            {/* Tabs */}
            <div className="flex border-b border-slate-800">
              <button
                onClick={() => setActiveTab('all-time')}
                className={`flex-1 py-4 text-center text-sm font-sans font-bold transition-all duration-200 border-b-2 ${
                  activeTab === 'all-time' 
                    ? 'border-[#F97316] text-[#F97316] bg-[#1E293B]' 
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                All-Time Rankings
              </button>
              <button
                onClick={() => setActiveTab('weekly')}
                className={`flex-1 py-4 text-center text-sm font-sans font-bold transition-all duration-200 border-b-2 ${
                  activeTab === 'weekly' 
                    ? 'border-[#F97316] text-[#F97316] bg-[#1E293B]' 
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                Weekly Rankings
              </button>
            </div>

            {/* List Header */}
            <div className="px-6 py-3 bg-[#0B1222] border-b border-slate-800/60 flex items-center justify-between text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              <div className="flex items-center space-x-4">
                <span className="w-8 text-center">Rank</span>
                <span>Hero Citizen</span>
              </div>
              <div className="flex items-center space-x-8">
                <span className="w-16 text-center">Reports</span>
                <span className="w-16 text-center">Points</span>
              </div>
            </div>

            {/* List Body */}
            {leaderboardUsers.length === 0 ? (
              <div className="text-center py-16 text-slate-600 text-sm font-sans">No user metrics recorded yet.</div>
            ) : (
              <div className="divide-y divide-slate-800/40">
                {leaderboardUsers.map((user, idx) => {
                  const rank = idx + 1;
                  const isMe = user.id === currentUserId;
                  const isTop3 = rank <= 3;

                  return (
                    <div 
                      key={user.id}
                      className={`px-6 py-4 flex items-center justify-between transition-colors duration-150 ${
                        isMe ? 'bg-[#F97316]/5 border-l-4 border-[#F97316]' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      {/* Left: Rank & Info */}
                      <div className="flex items-center space-x-4 min-w-0">
                        {/* Rank Medals */}
                        <div className="w-8 flex justify-center shrink-0">
                          {rank === 1 && <Medal className="h-6 w-6 text-amber-400 fill-amber-400/10" />}
                          {rank === 2 && <Medal className="h-6 w-6 text-slate-300 fill-slate-300/10" />}
                          {rank === 3 && <Medal className="h-6 w-6 text-orange-600 fill-orange-600/10" />}
                          {rank > 3 && <span className="font-mono text-xs font-bold text-slate-500">{rank}</span>}
                        </div>

                        {/* Photo & Name */}
                        <img 
                          src={user.photoURL} 
                          alt={user.name} 
                          className="h-10 w-10 rounded-full border border-slate-800 shrink-0 object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="font-sans font-bold text-sm text-slate-200 truncate flex items-center space-x-1.5">
                            <span>{user.name}</span>
                            {isMe && <span className="bg-[#F97316] text-white text-[9px] font-mono font-black px-1.5 py-0.5 rounded-full">YOU</span>}
                          </p>
                          <p className="text-[10px] font-mono text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>

                      {/* Right: Score/Stats */}
                      <div className="flex items-center space-x-8 text-xs font-mono font-bold shrink-0">
                        <span className="w-16 text-center text-slate-400">{user.totalReports} reports</span>
                        <span className="w-16 text-center text-[#F97316] font-black">{user.points} pts</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Current User rank float card if logged in */}
          {myRank && (
            <div className="bg-gradient-to-r from-[#F97316]/10 to-transparent border border-[#F97316]/20 rounded-3xl p-6 shadow-lg flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-[#F97316] text-white p-2.5 rounded-2xl shrink-0 font-mono font-black text-lg">
                  #{myRank.rank}
                </div>
                <div>
                  <p className="font-sans font-black text-slate-200">Your Standing</p>
                  <p className="text-xs text-slate-500 font-sans mt-0.5">Climb the ranks by upvoting issues and filing new diagnostics reports.</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xl font-mono font-black text-[#F97316]">{myRank.profile.points} Points</p>
                <p className="text-[10px] text-slate-500 font-mono">earned across {myRank.profile.totalReports} reports</p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT 1 COLUMN: Points Rule Sheet & Badges */}
        <div className="space-y-6">
          {/* Rules / System */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <span className="text-[10px] font-mono text-orange-400 font-bold uppercase tracking-widest block">Gamification Mechanics</span>
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center bg-[#0B1222] p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">File civic report</span>
                <span className="text-orange-400 font-bold">+10 pts</span>
              </div>
              <div className="flex justify-between items-center bg-[#0B1222] p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Report gets verified</span>
                <span className="text-orange-400 font-bold">+15 pts bonus</span>
              </div>
              <div className="flex justify-between items-center bg-[#0B1222] p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Upvote/Verify an issue</span>
                <span className="text-orange-400 font-bold">+2 pts</span>
              </div>
              <div className="flex justify-between items-center bg-[#0B1222] p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Issue resolved by crew</span>
                <span className="text-orange-400 font-bold">+25 pts bonus</span>
              </div>
            </div>
          </div>

          {/* Badges Cabinet Shelf */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <span className="text-[10px] font-mono text-orange-400 font-bold uppercase tracking-widest block">Achievements Badges</span>
            <div className="space-y-4">
              {BADGES.map((badge, idx) => (
                <div key={idx} className={`flex items-start space-x-3.5 p-3 border rounded-2xl ${badge.color}`}>
                  <span className="text-2xl shrink-0 mt-0.5">{badge.icon}</span>
                  <div>
                    <h4 className="font-sans font-bold text-xs text-slate-200">{badge.name}</h4>
                    <p className="text-[10px] text-slate-500 font-sans mt-0.5 leading-normal">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
