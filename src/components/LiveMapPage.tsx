import { useState, useEffect, useRef } from 'react';
import { 
  Filter, MapPin, Search, Grid, Eye, EyeOff, Plus, AlertTriangle, 
  CheckCircle, ArrowUp, ArrowRight, Calendar, Info 
} from 'lucide-react';
import L from 'leaflet';
import { CivicIssue } from '../types';

interface LiveMapPageProps {
  issues: CivicIssue[];
  setCurrentTab: (tab: string) => void;
  setSelectedIssueId: (id: string | null) => void;
  onSelectMapCoordinate?: (coords: { lat: number; lng: number }) => void;
  theme?: 'dark' | 'light';
}

export default function LiveMapPage({ 
  issues, 
  setCurrentTab, 
  setSelectedIssueId,
  onSelectMapCoordinate,
  theme = 'dark'
}: LiveMapPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.FeatureGroup | null>(null);
  const heatmapLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Dynamically update tileLayer URL on theme changes
  useEffect(() => {
    if (tileLayerRef.current) {
      tileLayerRef.current.setUrl(
        theme === 'light'
          ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
          : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      );
    }
  }, [theme]);

  // Apply filters
  const filteredIssues = issues.filter((issue) => {
    const matchCategory = categoryFilter === 'All' || issue.category === categoryFilter;
    const matchSeverity = severityFilter === 'All' || issue.severity === severityFilter;
    const matchStatus = statusFilter === 'All' || issue.status === statusFilter;
    const matchSearch = 
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      issue.location.address.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSeverity && matchStatus && matchSearch;
  });

  const getSeverityColor = (severity: CivicIssue['severity']) => {
    switch (severity) {
      case 'Critical': return '#ef4444'; // Red
      case 'High': return '#f97316'; // Orange
      case 'Medium': return '#eab308'; // Yellow
      case 'Low': return '#10b981'; // Green
      default: return '#64748b';
    }
  };

  const getStatusIcon = (status: CivicIssue['status']) => {
    switch (status) {
      case 'Resolved': return '✅';
      case 'In Progress': return '🛠️';
      case 'Verified': return '🛡️';
      default: return '⚠️';
    }
  };

  // Re-render markers when filtered issues or heatmap toggled
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Map if not present
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [12.9716, 77.5946],
        zoom: 13,
        zoomControl: false,
        attributionControl: false
      });

      const tileLayer = L.tileLayer(
        theme === 'light' 
          ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
          : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', 
        { maxZoom: 20 }
      ).addTo(map);
      tileLayerRef.current = tileLayer;

      // Add Zoom control at top right
      L.control.zoom({
        position: 'topright'
      }).addTo(map);

      mapInstanceRef.current = map;

      // Handle map clicks for reporting issues directly
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        // Optional quick reporting tooltip or popup
        const reportPopup = L.popup()
          .setLatLng([lat, lng])
          .setContent(`
            <div class="text-slate-900 p-2 font-sans">
              <p class="font-bold text-sm mb-1.5">File Report Here?</p>
              <button 
                id="quick-report-btn" 
                class="bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg w-full flex items-center justify-center space-x-1"
              >
                <span>Report Issue Here</span>
              </button>
            </div>
          `);
        
        reportPopup.openOn(map);

        // Bind event to quick-report-btn after DOM loads
        setTimeout(() => {
          const btn = document.getElementById('quick-report-btn');
          if (btn) {
            btn.onclick = () => {
              if (onSelectMapCoordinate) {
                onSelectMapCoordinate({ lat, lng });
              }
              setCurrentTab('report');
            };
          }
        }, 100);
      });
    }

    const map = mapInstanceRef.current;

    // Clear previous markers
    if (markersGroupRef.current) {
      map.removeLayer(markersGroupRef.current);
    }
    if (heatmapLayerGroupRef.current) {
      map.removeLayer(heatmapLayerGroupRef.current);
    }

    markersGroupRef.current = L.featureGroup().addTo(map);
    heatmapLayerGroupRef.current = L.layerGroup().addTo(map);

    // Render Heatmap Layer (glowing overlapping radial centers for issue densities)
    if (showHeatmap) {
      filteredIssues.forEach((issue) => {
        const color = getSeverityColor(issue.severity);
        // Outer glowing ring
        L.circle([issue.location.lat, issue.location.lng], {
          radius: 350,
          color: color,
          weight: 0,
          fillColor: color,
          fillOpacity: 0.15
        }).addTo(heatmapLayerGroupRef.current!);

        // Inner core
        L.circle([issue.location.lat, issue.location.lng], {
          radius: 120,
          color: color,
          weight: 0,
          fillColor: color,
          fillOpacity: 0.35
        }).addTo(heatmapLayerGroupRef.current!);
      });
    }

    // Render Standard Pins with Popups
    filteredIssues.forEach((issue) => {
      const color = getSeverityColor(issue.severity);
      const iconHtml = `
        <div class="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white shadow-xl relative" style="background-color: ${color}">
          <span class="text-xs mb-0.5">${getStatusIcon(issue.status)}</span>
          <div class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-white z-[-1]" style="background-color: ${color}"></div>
        </div>
      `;

      const customPin = L.divIcon({
        html: iconHtml,
        className: 'custom-pin',
        iconSize: [32, 32],
        iconAnchor: [16, 32]
      });

      const marker = L.marker([issue.location.lat, issue.location.lng], {
        icon: customPin
      }).addTo(markersGroupRef.current!);

      // Popup Content using elegant custom templates
      const popupContent = `
        <div class="p-3 w-64 text-slate-200 font-sans bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative" style="background-color: #0f172a; border-radius: 16px; padding: 14px; max-width: 270px;">
          <div class="h-28 w-full rounded-xl overflow-hidden mb-2.5 bg-slate-950">
            ${issue.imageUrl === "No verified image available" ? `
              <div class="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500 p-2 text-center" style="height: 112px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom: 4px;"><line x1="2" x2="22" y1="2" y2="22"/><path d="M10.41 10.41a2 2 0 1 1-2.83-2.83"/><line x1="13.5" x2="16" y1="13.5" y2="16"/><path d="M4 21a2 2 0 0 1-2-2V5a2 2 0 0 1 1.7-1.99"/><path d="M10.21 4.58A2 2 0 0 1 12 4h7a2 2 0 0 1 2 2v7.21a2 2 0 0 1-.58 1.41l-2.42 2.42"/><path d="M2 15h11"/></svg>
                <span style="font-family: sans-serif; font-size: 10px; font-weight: 500; color: #94a3b8;">No verified image available</span>
              </div>
            ` : `
              <img src="${issue.imageUrl}" alt="${issue.title}" class="w-full h-full object-cover" />
            `}
          </div>
          <span class="text-[9px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-full" style="background-color: ${color}20; color: ${color}; border: 1px solid ${color}30;">
            ${issue.category} • ${issue.severity}
          </span>
          <h4 class="font-bold text-sm text-white line-clamp-1 mt-2 mb-1">${issue.title}</h4>
          <p class="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">${issue.description}</p>
          <div class="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
            <span class="text-slate-400 font-mono">👍 ${issue.upvotes.length} upvotes</span>
            <button 
              id="view-issue-${issue.id}" 
              class="text-orange-500 font-bold hover:text-orange-400 flex items-center space-x-0.5"
              style="background: none; border: none; cursor: pointer;"
            >
              <span>View Details</span>
              <span>→</span>
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        closeButton: false,
        className: 'custom-leaflet-popup'
      });

      marker.on('popupopen', () => {
        // Add dynamic redirect on view details click
        const btn = document.getElementById(`view-issue-${issue.id}`);
        if (btn) {
          btn.onclick = () => {
            setSelectedIssueId(issue.id);
            setCurrentTab('issue-detail');
          };
        }
      });
    });

    // Auto-fit bounds if we have issues
    if (filteredIssues.length > 0 && mapInstanceRef.current) {
      try {
        const bounds = L.latLngBounds(filteredIssues.map(i => [i.location.lat, i.location.lng]));
        mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40] });
      } catch (err) {
        console.warn("Bounds fit skipped:", err);
      }
    }

  }, [issues, categoryFilter, severityFilter, statusFilter, searchQuery, showHeatmap, onSelectMapCoordinate, setSelectedIssueId, setCurrentTab, theme]);

  const categories = ['All', 'Pothole', 'Water Leakage', 'Broken Streetlight', 'Waste Management', 'Public Property Damage', 'Other'];
  const severities = ['All', 'Low', 'Medium', 'High', 'Critical'];
  const statuses = ['All', 'Reported', 'Verified', 'In Progress', 'Resolved'];

  return (
    <div id="live-map-view" className="h-[calc(100vh-64px)] w-full flex flex-col md:flex-row bg-slate-950 relative overflow-hidden">
      {/* 1. FILTER SIDEBAR */}
      <div id="filter-sidebar" className="w-full md:w-80 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-6 flex flex-col gap-5 shrink-0 z-50">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2 text-white">
            <Filter className="h-4 w-4 text-orange-500" />
            <h2 className="font-sans font-black text-lg tracking-tight">Issue Filters</h2>
          </div>
          <span className="text-xs font-mono font-bold bg-slate-800 px-2 py-0.5 rounded-full text-slate-400">
            {filteredIssues.length} found
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-600" />
          <input
            type="text"
            placeholder="Search address or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 text-slate-200 placeholder-slate-600 rounded-xl border border-slate-850 p-2.5 pl-9 outline-none focus:border-orange-500/50 text-xs transition-colors"
          />
        </div>

        {/* Category Selector */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full bg-slate-950 text-slate-300 rounded-xl border border-slate-850 p-2.5 text-xs focus:border-orange-500/50 outline-none"
          >
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Severity Selector */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Severity</span>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="w-full bg-slate-950 text-slate-300 rounded-xl border border-slate-850 p-2.5 text-xs focus:border-orange-500/50 outline-none"
          >
            {severities.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Status Selector */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-950 text-slate-300 rounded-xl border border-slate-850 p-2.5 text-xs focus:border-orange-500/50 outline-none"
          >
            {statuses.map(st => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>

        {/* Heatmap Toggle Layer */}
        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`flex items-center justify-between w-full p-3 rounded-2xl border transition-all duration-200 text-xs font-bold ${
            showHeatmap 
              ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 shadow-lg' 
              : 'bg-slate-950 text-slate-400 border-slate-850 hover:border-slate-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Grid className="h-4 w-4" />
            <span>Density Heatmap Overlay</span>
          </div>
          {showHeatmap ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>

        <div className="mt-auto bg-slate-950/50 p-4 border border-slate-850 rounded-2xl flex items-start gap-3">
          <Info className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
          <p className="text-[10px] text-slate-500 leading-relaxed font-sans">
            Click anywhere on the map grid to register coordinates, file a new custom petition, and summon the CivicMind diagnostic pipeline.
          </p>
        </div>
      </div>

      {/* 2. MAP CONTAINER */}
      <div id="map-canvas-container" className="flex-1 h-full w-full relative">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Map Legend Overlay */}
        <div className="absolute bottom-6 left-6 z-50 bg-slate-900/90 border border-slate-800 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl flex flex-wrap items-center gap-4 text-xs font-mono">
          <div className="flex items-center space-x-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-500" />
            <span className="text-slate-300 font-bold">Critical</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-orange-500" />
            <span className="text-slate-300">High</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-500" />
            <span className="text-slate-300">Medium</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-slate-300">Low</span>
          </div>
        </div>
      </div>
    </div>
  );
}
