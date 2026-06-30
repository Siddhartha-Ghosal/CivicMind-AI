import { Shield, CheckCircle, Flame, Users, ArrowRight, Upload, Sparkles, MessageSquare, AlertTriangle, ArrowUp, ImageOff } from 'lucide-react';
import { CivicIssue } from '../types';

interface LandingPageProps {
  issues: CivicIssue[];
  setCurrentTab: (tab: string) => void;
  setSelectedIssueId: (id: string | null) => void;
  onLogin: () => void;
  isLoggedIn: boolean;
}

export default function LandingPage({ 
  issues, 
  setCurrentTab, 
  setSelectedIssueId,
  onLogin,
  isLoggedIn
}: LandingPageProps) {
  
  // Calculate stats dynamically from issues list
  const totalIssues = issues.length;
  const resolvedIssues = issues.filter(i => i.status === 'Resolved').length;
  const activeIssues = issues.filter(i => i.status !== 'Resolved').length;
  
  // Extract unique cities or fall back to standard counts
  const cities = new Set(issues.map(i => {
    const addr = i.location.address.toLowerCase();
    if (addr.includes('bengaluru') || addr.includes('bangalore')) return 'Bengaluru';
    if (addr.includes('mumbai')) return 'Mumbai';
    if (addr.includes('delhi')) return 'Delhi';
    if (addr.includes('pune')) return 'Pune';
    if (addr.includes('hyderabad')) return 'Hyderabad';
    return 'Bengaluru';
  }));
  const citiesCovered = Math.max(cities.size, 1);

  // Latest 3 issues
  const latestIssues = issues.slice(0, 3);

  const getSeverityBadgeColor = (severity: CivicIssue['severity']) => {
    switch (severity) {
      case 'Critical': return 'bg-red-500/10 text-red-400 border-red-500/25';
      case 'High': return 'bg-orange-500/10 text-orange-400 border-orange-500/25';
      case 'Medium': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25';
      case 'Low': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/25';
    }
  };

  const getStatusBadgeColor = (status: CivicIssue['status']) => {
    switch (status) {
      case 'Reported': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Verified': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'In Progress': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'Resolved': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div id="landing-page" className="w-full bg-[#0F172A] text-slate-200 min-h-screen">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-36 px-4">
        {/* Ambient glow backgrounds */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#F97316]/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Tagline Badge */}
          <div className="inline-flex items-center space-x-2 bg-[#1E293B] border border-slate-800 rounded-full px-4 py-1.5 mb-6 shadow-inner">
            <Sparkles className="h-4 w-4 text-[#F97316] animate-pulse" />
            <span className="text-xs font-semibold text-slate-300 font-mono tracking-wide">
              Empowering Citizens with CivicMind AI
            </span>
          </div>

          <h1 className="font-sans font-black text-5xl md:text-7xl tracking-tight text-white leading-[1.1] mb-6">
            Fix Your City. <br />
            <span className="bg-gradient-to-r from-[#F97316] via-orange-400 to-amber-500 bg-clip-text text-transparent">
              Together.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base md:text-xl font-sans text-slate-400 leading-relaxed mb-10">
            Report local potholes, leaking pipes, broken streetlights, or waste dumps. 
            Our advanced AI instantly analyzes reports, drafts municipal petitions, and rallies the community for rapid resolution.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <button
              onClick={() => {
                if (isLoggedIn) {
                  setCurrentTab('report');
                } else {
                  onLogin();
                }
              }}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-[#F97316] hover:bg-orange-600 text-white font-sans font-bold px-8 py-4 rounded-2xl shadow-xl shadow-orange-500/10 hover:shadow-orange-500/25 transition-all duration-300 text-base"
            >
              <span>Report an Issue</span>
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              onClick={() => setCurrentTab('map')}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-[#1E293B] hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white px-8 py-4 rounded-2xl transition-all duration-300 text-base"
            >
              <span>Explore Live Map</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Live Stats Counter Section */}
      <section className="border-t border-b border-slate-800/60 bg-[#1E293B]/20 py-12 px-4 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex flex-col items-center justify-center text-center p-4 border-r border-slate-800/40 last:border-0">
              <span className="text-4xl md:text-5xl font-mono font-black text-[#F97316] mb-2">
                {totalIssues}
              </span>
              <div className="flex items-center space-x-1.5 text-slate-400 font-sans font-medium text-xs md:text-sm">
                <AlertTriangle className="h-4 w-4 text-orange-500/70" />
                <span>Total Issues Reported</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-4 border-r border-slate-800/40 last:border-0">
              <span className="text-4xl md:text-5xl font-mono font-black text-emerald-400 mb-2">
                {resolvedIssues}
              </span>
              <div className="flex items-center space-x-1.5 text-slate-400 font-sans font-medium text-xs md:text-sm">
                <CheckCircle className="h-4 w-4 text-emerald-400/70" />
                <span>Resolved & Fixed</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-4 border-r border-slate-800/40 last:border-0">
              <span className="text-4xl md:text-5xl font-mono font-black text-blue-400 mb-2">
                {activeIssues}
              </span>
              <div className="flex items-center space-x-1.5 text-slate-400 font-sans font-medium text-xs md:text-sm">
                <Flame className="h-4 w-4 text-blue-400/70 animate-pulse" />
                <span>Active Complaints</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center text-center p-4 last:border-0">
              <span className="text-4xl md:text-5xl font-mono font-black text-white mb-2">
                {citiesCovered}
              </span>
              <div className="flex items-center space-x-1.5 text-slate-400 font-sans font-medium text-xs md:text-sm">
                <Users className="h-4 w-4 text-slate-400/70" />
                <span>Cities Active</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works - 3 Step Visual Flow */}
      <section className="py-24 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-sans font-black text-3xl md:text-4xl tracking-tight text-white mb-4">
            How It Works
          </h2>
          <p className="text-slate-400 max-w-lg mx-auto font-sans text-sm md:text-base">
            Simple 3-step platform to bring municipal accountability to your doorstep.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          {/* Connector line */}
          <div className="hidden md:block absolute top-1/2 left-[15%] right-[15%] h-0.5 border-t border-dashed border-slate-800 -translate-y-12 z-0" />

          {/* Step 1 */}
          <div className="flex flex-col items-center text-center relative z-10 group">
            <div className="bg-[#1E293B] border border-slate-800 p-6 rounded-3xl mb-6 shadow-xl group-hover:border-[#F97316]/40 transition-all duration-300">
              <Upload className="h-8 w-8 text-[#F97316]" />
            </div>
            <h3 className="font-sans font-bold text-xl text-slate-200 mb-2">1. Snap & Upload</h3>
            <p className="text-slate-400 font-sans text-sm leading-relaxed max-w-xs">
              Take a photo of any pothole, broken streetlight, or garbage dump on your phone. Upload it in one click.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center relative z-10 group">
            <div className="bg-[#1E293B] border border-slate-800 p-6 rounded-3xl mb-6 shadow-xl group-hover:border-[#F97316]/40 transition-all duration-300">
              <Sparkles className="h-8 w-8 text-[#F97316]" />
            </div>
            <h3 className="font-sans font-bold text-xl text-slate-200 mb-2">2. CivicMind AI Analysis</h3>
            <p className="text-slate-400 font-sans text-sm leading-relaxed max-w-xs">
              Our advanced AI detects the issue, rates the severity, maps coordinates, and automatically drafts an official municipal petition.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center relative z-10 group">
            <div className="bg-[#1E293B] border border-slate-800 p-6 rounded-3xl mb-6 shadow-xl group-hover:border-[#F97316]/40 transition-all duration-300">
              <MessageSquare className="h-8 w-8 text-[#F97316]" />
            </div>
            <h3 className="font-sans font-bold text-xl text-slate-200 mb-2">3. Community Push</h3>
            <p className="text-slate-400 font-sans text-sm leading-relaxed max-w-xs">
              Get community upvotes. Once 5 citizens confirm, the petition triggers. Download the auto-generated complaint letter as PDF!
            </p>
          </div>
        </div>
      </section>

      {/* 4. Featured Recent Issues Section */}
      <section className="bg-[#1E293B]/10 py-24 px-4 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-12 gap-4">
            <div>
              <h2 className="font-sans font-black text-3xl md:text-4xl tracking-tight text-white mb-2">
                Recent Civic Reports
              </h2>
              <p className="text-slate-400 font-sans text-sm md:text-base">
                See what issues are actively being handled and verified by local heroes nearby.
              </p>
            </div>
            <button
              onClick={() => setCurrentTab('map')}
              className="flex items-center space-x-2 text-[#F97316] hover:text-orange-400 font-sans font-bold text-sm tracking-wide bg-orange-500/5 px-4 py-2 border border-orange-500/10 rounded-xl hover:bg-orange-500/10 transition-all duration-200"
            >
              <span>View All on Map</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {latestIssues.length === 0 ? (
            <div className="text-center py-16 bg-[#1E293B]/40 border border-slate-800 rounded-3xl">
              <AlertTriangle className="h-12 w-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 font-sans font-semibold">No issues reported yet.</p>
              <p className="text-slate-500 font-sans text-sm mt-1">Be the first community hero to file a report!</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-8">
              {latestIssues.map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => {
                    setSelectedIssueId(issue.id);
                    setCurrentTab('issue-detail');
                  }}
                  className="bg-[#1E293B] border border-slate-800 rounded-3xl overflow-hidden cursor-pointer hover:border-slate-700 hover:scale-[1.01] transition-all duration-200 shadow-xl flex flex-col h-full group"
                >
                  {/* Card Image */}
                  <div className="h-48 relative overflow-hidden bg-slate-950">
                    {issue.imageUrl === "No verified image available" ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500 p-4 text-center border-b border-slate-800">
                        <ImageOff className="h-10 w-10 text-slate-600 mb-2" />
                        <span className="text-xs font-sans font-medium text-slate-400">No verified image available</span>
                        <span className="text-[10px] font-mono text-slate-500 mt-1">Image did not pass relevance check</span>
                      </div>
                    ) : (
                      <img
                        src={issue.imageUrl}
                        alt={issue.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${getSeverityBadgeColor(issue.severity)} shadow-md backdrop-blur-md bg-opacity-70`}>
                        {issue.severity}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${getStatusBadgeColor(issue.status)} shadow-md backdrop-blur-md bg-opacity-70`}>
                        {issue.status}
                      </span>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-sans font-bold text-lg text-slate-200 group-hover:text-white line-clamp-2 leading-snug mb-3">
                      {issue.title}
                    </h3>
                    <p className="text-slate-400 font-sans text-sm line-clamp-2 leading-relaxed mb-4">
                      {issue.description}
                    </p>

                    {/* Meta info */}
                    <div className="mt-auto pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs font-mono text-slate-400">
                      <div className="flex items-center space-x-1 text-slate-300">
                        <Users className="h-3.5 w-3.5 text-orange-500" />
                        <span className="font-bold">{issue.upvotes.length} Votes</span>
                      </div>
                      <div className="flex items-center space-x-1 text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-md">
                        <ArrowUp className="h-3 w-3 fill-orange-400" />
                        <span>+{issue.points} pts</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Footer */}
      <footer className="border-t border-slate-800 bg-[#0B1222] py-12 px-4 text-center text-slate-500 text-sm font-sans mb-10">
        <p className="flex justify-center items-center gap-1.5 text-slate-400 mb-2">
          <Shield className="h-4 w-4 text-[#F97316] fill-[#F97316]/10" />
          <span className="font-bold text-slate-300">Community Hero</span> — Civic Issue Action Network
        </p>
        <p>Built with Google Gemini 2.5 Pro & Firebase Auth & Firestore</p>
        <p className="mt-4 text-xs text-slate-600">© 2026 Community Hero. All rights reserved.</p>
      </footer>
    </div>
  );
}
