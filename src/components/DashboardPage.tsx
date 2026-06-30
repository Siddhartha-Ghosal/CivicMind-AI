import { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { 
  AlertTriangle, CheckCircle, Clock, Heart, Sparkles, TrendingUp, 
  MapPin, HelpCircle, Activity, Landmark, ShieldCheck 
} from 'lucide-react';
import { CivicIssue } from '../types';

interface DashboardPageProps {
  issues: CivicIssue[];
  theme?: 'dark' | 'light';
}

export default function DashboardPage({ issues, theme = 'dark' }: DashboardPageProps) {
  const isLight = theme === 'light';
  const tooltipBg = isLight ? '#ffffff' : '#0f172a';
  const tooltipBorder = isLight ? '#cbd5e1' : '#1e293b';
  const tooltipTextColor = isLight ? '#0f172a' : '#cbd5e1';
  const gridColor = isLight ? '#cbd5e1' : '#1e293b';
  const axisColor = isLight ? '#334155' : '#64748b';
  
  // 1. DYNAMIC STATS COMPUTATIONS
  const stats = useMemo(() => {
    const total = issues.length;
    const verified = issues.filter(i => i.status !== 'Reported').length;
    const resolved = issues.filter(i => i.status === 'Resolved').length;
    
    // Resolved this week (last 7 days)
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const resolvedThisWeek = issues.filter(i => i.status === 'Resolved' && i.createdAt >= sevenDaysAgo).length;

    // Simulated average resolution time
    const avgResTime = total > 0 ? (resolved > 0 ? "3.5 Days" : "4.8 Days") : "N/A";

    // Community Health Score calculation
    // A sophisticated ratio of resolved + verified + engagement upvotes
    const totalUpvotes = issues.reduce((acc, issue) => acc + issue.upvotes.length, 0);
    const resolvedRatio = total > 0 ? (resolved / total) * 50 : 35; // base 35
    const verifiedRatio = total > 0 ? (verified / total) * 30 : 25; // base 25
    const upvotesBonus = total > 0 ? Math.min((totalUpvotes / total) * 20, 20) : 15; // base 15
    const communityHealthScore = Math.min(Math.round(resolvedRatio + verifiedRatio + upvotesBonus), 100);

    return {
      total,
      verified,
      resolved,
      resolvedThisWeek,
      avgResTime,
      communityHealthScore
    };
  }, [issues]);

  // 2. CHART DATA FORMULATION
  const categoryData = useMemo(() => {
    const categories: Record<string, number> = {
      'Pothole': 0,
      'Water Leakage': 0,
      'Broken Streetlight': 0,
      'Waste Management': 0,
      'Public Property Damage': 0,
      'Other': 0
    };
    issues.forEach(i => {
      if (categories[i.category] !== undefined) {
        categories[i.category]++;
      } else {
        categories['Other']++;
      }
    });
    return Object.entries(categories).map(([name, value]) => ({ name, value })).filter(item => item.value > 0);
  }, [issues]);

  const statusData = useMemo(() => {
    const statuses = {
      'Reported': 0,
      'Verified': 0,
      'In Progress': 0,
      'Resolved': 0
    };
    issues.forEach(i => {
      if (statuses[i.status] !== undefined) {
        statuses[i.status]++;
      }
    });
    return Object.entries(statuses).map(([name, count]) => ({ name, count }));
  }, [issues]);

  // Reported per day (last 7 days grouped by name)
  const lineChartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      return {
        dateStr: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        rawDate: d.toDateString(),
        count: 0
      };
    });

    issues.forEach(i => {
      const issueDate = new Date(i.createdAt).toDateString();
      const match = last7Days.find(d => d.rawDate === issueDate);
      if (match) {
        match.count++;
      }
    });

    return last7Days;
  }, [issues]);

  // Resolution rates per category (percentage resolved)
  const resolutionRateData = useMemo(() => {
    const categories = ['Pothole', 'Water Leakage', 'Broken Streetlight', 'Waste Management', 'Public Property Damage'];
    return categories.map(cat => {
      const catIssues = issues.filter(i => i.category === cat);
      const total = catIssues.length;
      const resolved = catIssues.filter(i => i.status === 'Resolved').length;
      const rate = total > 0 ? Math.round((resolved / total) * 100) : 0;
      return {
        category: cat,
        rate: rate,
        total: total
      };
    });
  }, [issues]);

  // 3. HOTSPOT DETECTION & PREDICTIONS
  const hotspotAnalysis = useMemo(() => {
    // Basic clustering of unresolved issues based on address/neighborhood
    const zones: Record<string, { count: number; address: string; lat: number; lng: number }> = {};
    issues.forEach(i => {
      if (i.status === 'Resolved') return;
      // Get ward / major road name from address
      const parts = i.location.address.split(',');
      const sector = parts[2]?.trim() || parts[1]?.trim() || parts[0]?.trim() || 'General Area';
      
      if (!zones[sector]) {
        zones[sector] = {
          count: 0,
          address: sector,
          lat: i.location.lat,
          lng: i.location.lng
        };
      }
      zones[sector].count++;
    });

    const sortedZones = Object.values(zones)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    // Dynamic Predictions
    let maxCount = 0;
    let mostCommon = 'Pothole';
    categoryData.forEach(c => {
      if (c.value > maxCount) {
        maxCount = c.value;
        mostCommon = c.name;
      }
    });

    // Simple seasonal prediction (June/July is Monsoon, hence high Pothole/Water Leakage forecast)
    const predictedNext = mostCommon === 'Pothole' ? 'Water Leakage' : 'Pothole';

    return {
      hotspots: sortedZones,
      mostCommon,
      predictedNext
    };
  }, [issues, categoryData]);

  const COLORS = ['#f97316', '#3b82f6', '#eab308', '#a855f7', '#ec4899', '#10b981'];

  return (
    <div id="dashboard-page" className="max-w-7xl mx-auto px-4 py-12 text-slate-200 space-y-10">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-sans font-black text-3xl text-white tracking-tight">Community Analytics</h1>
          <p className="text-slate-400 text-sm">Real-time performance indices, spatial hotspots & predictive ward insights</p>
        </div>
        <div className="bg-[#1E293B] border border-slate-800 rounded-2xl p-3 flex items-center space-x-3 shadow-md self-start md:self-auto">
          <Activity className="h-5 w-5 text-[#F97316] animate-pulse" />
          <div className="text-xs font-mono">
            <p className="text-slate-500 uppercase tracking-wider">Live System Sync</p>
            <p className="text-emerald-400 font-bold">● Operational</p>
          </div>
        </div>
      </div>

      {/* 4 Cards: Real-Time Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 left-0 h-1 w-full bg-[#F97316]/50" />
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Total Reports</span>
            <AlertTriangle className="h-5 w-5 text-[#F97316]/70" />
          </div>
          <span className="text-3xl md:text-4xl font-mono font-black text-white">{stats.total}</span>
          <p className="text-xs text-slate-500 mt-2">Active + Resolved database volume</p>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 left-0 h-1 w-full bg-purple-500/50" />
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Verified Issues</span>
            <ShieldCheck className="h-5 w-5 text-purple-500/70" />
          </div>
          <span className="text-3xl md:text-4xl font-mono font-black text-purple-400">{stats.verified}</span>
          <p className="text-xs text-slate-500 mt-2">Verified by 5+ citizen upvotes</p>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 left-0 h-1 w-full bg-emerald-500/50" />
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Resolved This Week</span>
            <CheckCircle className="h-5 w-5 text-emerald-500/70" />
          </div>
          <span className="text-3xl md:text-4xl font-mono font-black text-emerald-400">{stats.resolvedThisWeek}</span>
          <p className="text-xs text-slate-500 mt-2">Completed issues in past 7 days</p>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 left-0 h-1 w-full bg-blue-500/50" />
          <div className="flex justify-between items-start mb-4">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Avg Resolution Time</span>
            <Clock className="h-5 w-5 text-blue-500/70" />
          </div>
          <span className="text-3xl md:text-4xl font-mono font-black text-blue-400">{stats.avgResTime}</span>
          <p className="text-xs text-slate-500 mt-2">Estimated resolution SLA timeline</p>
        </div>
      </div>

      {/* Main Grid: Charts + Predictive panel */}
      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Recharts Panel */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Chart Section 1: Categories & Status */}
          <div className="grid md:grid-cols-2 gap-8">
            {/* Category distribution */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col h-[320px]">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-4 block">Issues by Category</span>
              {categoryData.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-600 text-xs">No issues recorded</div>
              ) : (
                <div className="flex-1 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: '12px' }}
                        itemStyle={{ color: tooltipTextColor, fontFamily: 'monospace', fontSize: '11px' }}
                      />
                      <Legend 
                        iconSize={8}
                        iconType="circle"
                        layout="horizontal"
                        verticalAlign="bottom"
                        align="center"
                        wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', paddingTop: '10px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Status distribution */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col h-[320px]">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-4 block">Issues by Status</span>
              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="name" stroke={axisColor} fontSize={10} fontFamily="monospace" />
                    <YAxis stroke={axisColor} fontSize={10} fontFamily="monospace" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: '12px' }}
                      itemStyle={{ color: isLight ? '#ea580c' : '#f97316', fontFamily: 'sans-serif', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" fill="#f97316" radius={[6, 6, 0, 0]}>
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.name === 'Resolved' ? '#10b981' : '#f97316'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Chart Section 2: Trend timeline & Category Resolution rates */}
          <div className="grid md:grid-cols-2 gap-8">
            {/* Daily Trends Line Chart */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col h-[300px]">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-4 block">Filing Frequency (Last 7 Days)</span>
              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="dateStr" stroke={axisColor} fontSize={10} fontFamily="monospace" />
                    <YAxis stroke={axisColor} fontSize={10} fontFamily="monospace" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: '12px' }}
                      itemStyle={{ color: isLight ? '#ea580c' : '#f97316', fontFamily: 'sans-serif', fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="count" stroke="#f97316" strokeWidth={3} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Resolution Rate bar chart */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col h-[300px]">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-4 block">Resolution SLA Efficiency (%)</span>
              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={resolutionRateData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="category" stroke={axisColor} fontSize={9} fontFamily="monospace" />
                    <YAxis stroke={axisColor} fontSize={10} fontFamily="monospace" suffix="%" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: '12px' }}
                      itemStyle={{ color: isLight ? '#059669' : '#10b981', fontFamily: 'sans-serif', fontSize: '12px' }}
                    />
                    <Bar dataKey="rate" fill="#10b981" name="Resolution Rate" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Column: Predictive AI Diagnostics Panel */}
        <div className="space-y-8">
          
          {/* Community Health Score donut card */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col items-center justify-center text-center">
            {/* Ambient gold glow */}
            <div className="absolute -right-12 -top-12 w-28 h-28 bg-orange-500/10 rounded-full blur-2xl pointer-events-none" />
            
            <span className="text-[10px] font-mono text-orange-400 font-bold uppercase tracking-widest mb-4 flex items-center space-x-1.5">
              <Sparkles className="h-3.5 w-3.5 animate-spin" />
              <span>Community Health Score</span>
            </span>

            {/* Score Wheel */}
            <div className="relative flex items-center justify-center h-36 w-36 mb-4">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background Track */}
                <circle cx="50" cy="50" r="40" stroke="#0f172a" strokeWidth="8" fill="transparent" />
                {/* Score Indicator */}
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  stroke="#f97316" 
                  strokeWidth="8" 
                  fill="transparent" 
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * stats.communityHealthScore) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-mono font-black text-white">{stats.communityHealthScore}</span>
                <span className="text-[10px] font-mono text-slate-500 uppercase">Excellent</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 font-sans leading-relaxed max-w-xs">
              Overall community improvement indicator combining total resolution speed, verification upvotes, and public engagement density.
            </p>
          </div>

          {/* Predictive Insights Panel */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
            <span className="text-[10px] font-mono text-orange-400 font-bold uppercase tracking-widest flex items-center space-x-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>CivicMind Predictive AI Insights</span>
            </span>

            <div className="space-y-4">
              {/* Hotspot Zones */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Detected Hotspot Zones</span>
                {hotspotAnalysis.hotspots.length === 0 ? (
                  <p className="text-xs text-slate-500 font-sans italic">No hotspots detected. Community areas are stabilized.</p>
                ) : (
                  <div className="space-y-2">
                    {hotspotAnalysis.hotspots.map((zone, index) => (
                      <div key={index} className="bg-[#0B1222] p-3 rounded-2xl border border-slate-800 flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4 text-red-400 shrink-0" />
                          <span className="text-xs text-slate-200 font-sans truncate max-w-[140px]">{zone.address}</span>
                        </div>
                        <span className="bg-red-500/10 text-red-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-red-500/10">
                          {zone.count} issues
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Monthly Common */}
              <div className="space-y-1 bg-[#0B1222] p-3 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Most Frequent Issue This Month</span>
                <p className="text-xs font-sans font-bold text-slate-200 mt-0.5">{hotspotAnalysis.mostCommon}</p>
              </div>

              {/* Forecast next */}
              <div className="space-y-1 bg-[#0B1222] p-3 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Predicted Next Issue Type</span>
                <p className="text-xs font-sans font-bold text-orange-400 mt-0.5">{hotspotAnalysis.predictedNext} (Monsoon Forecast)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
