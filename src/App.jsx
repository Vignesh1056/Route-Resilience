import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Map, ShieldAlert, AlertTriangle, FileText, Menu, ChevronLeft, Clock, RefreshCw } from 'lucide-react';
import DashboardTab from './components/DashboardTab';
import RoadNetworkTab from './components/RoadNetworkTab';
import ResilienceAnalysisTab from './components/ResilienceAnalysisTab';
import DisasterSimulationTab from './components/DisasterSimulationTab';
import ReportsTab from './components/ReportsTab';

// Error Boundary Fallback UI
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0f] text-white p-6 text-center">
          <AlertTriangle className="text-cosmic-red animate-pulse mb-4" size={48} />
          <h2 className="text-2xl font-black text-white glow-red uppercase tracking-wider mb-2">NEURAL CORRIDOR BREAKDOWN</h2>
          <p className="text-xs text-cosmic-textSecondary max-w-md mb-6">
            The application encountered a critical WebGL or mapping runtime exception. This can occur due to graphic driver limitations.
          </p>
          <pre className="p-4 bg-white/5 rounded border border-white/10 text-xs text-cosmic-red font-mono mb-6 text-left max-w-2xl overflow-x-auto">
            {this.state.error?.toString()}
          </pre>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 bg-cosmic-cyan text-[#0a0a0f] font-bold rounded shadow-cyan-glow hover:bg-white hover:text-black transition-all text-xs uppercase tracking-widest"
          >
            Force System Reboot
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [time, setTime] = useState(new Date());

  // Global State for Road Network Vector Data
  const [geojsonLoaded, setGeojsonLoaded] = useState(false);
  const [loadingGeoJson, setLoadingGeoJson] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [errorLoading, setErrorLoading] = useState(null);

  // Formatted layers cached for maps
  const [deckRoads, setDeckRoads] = useState([]);
  const [leafletRoads, setLeafletRoads] = useState([]);
  
  // Dynamic stats calculated from geojson
  const [totalLengthKm, setTotalLengthKm] = useState(190650.23); // default approximations
  const [avgSegmentLength, setAvgSegmentLength] = useState(847.45);
  const [lengthStats, setLengthStats] = useState([]);

  // Simulation run log history (persisted in global state)
  const [simulationHistory, setSimulationHistory] = useState([]);

  // Top header live clock ticking
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Streaming Fetch lazy-loader for GeoJSON file
  const handleLoadGeoJson = async () => {
    if (geojsonLoaded || loadingGeoJson) return;
    
    setLoadingGeoJson(true);
    setLoadProgress(0);
    setErrorLoading(null);
    
    try {
      const response = await fetch('/bangalore_healed_graph.geojson');
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      
      const reader = response.body.getReader();
      const contentLength = +response.headers.get('Content-Length') || 92471839; // ~92MB default
      
      let receivedLength = 0;
      let chunks = [];
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        receivedLength += value.length;
        setLoadProgress((receivedLength / contentLength) * 100);
      }
      
      // Merge download chunks
      const chunksAll = new Uint8Array(receivedLength);
      let position = 0;
      for (let chunk of chunks) {
        chunksAll.set(chunk, position);
        position += chunk.length;
      }
      
      // Decode binary to JSON string
      const decoder = new TextDecoder("utf-8");
      const jsonText = decoder.decode(chunksAll);
      const data = JSON.parse(jsonText);
      
      // Coordinate Transform Bounds for Bangalore
      const BOUNDS = {
        minLat: 12.87, maxLat: 13.07,
        minLon: 77.48, maxLon: 77.68,
        pixelMax: 22662
      };
      const toLon = px => BOUNDS.minLon + (px / BOUNDS.pixelMax) * (BOUNDS.maxLon - BOUNDS.minLon);
      const toLat = py => BOUNDS.maxLat - (py / BOUNDS.pixelMax) * (BOUNDS.maxLat - BOUNDS.minLat);
      
      let deckLines = [];
      let leafletLines = [];
      let lengthSum = 0;
      let bins = { less100: 0, less500: 0, less1000: 0, less5000: 0, more5000: 0 };
      
      data.features.forEach((f, idx) => {
        const coords = f.geometry.coordinates.map(pt => [toLon(pt[0]), toLat(pt[1])]);
        const length = f.properties.edge_length_meters || 0;
        const isHealed = f.properties.is_healed_segment === 1;
        const stroke = f.properties.stroke;
        
        // Path formatted for Deck.gl (lon/lat)
        const roadItem = {
          path: coords,
          length,
          isHealed,
          stroke
        };
        
        deckLines.push(roadItem);
        lengthSum += length;
        
        // Categorize length distribution
        if (length < 100) bins.less100++;
        else if (length < 500) bins.less500++;
        else if (length < 1000) bins.less1000++;
        else if (length < 5000) bins.less5000++;
        else bins.more5000++;

        // Sample 1 in 5 for Leaflet (lat/lon)
        if (idx % 5 === 0) {
          leafletLines.push({
            positions: coords.map(pt => [pt[1], pt[0]]),
            length,
            isHealed,
            stroke
          });
        }
      });
      
      setDeckRoads(deckLines);
      setLeafletRoads(leafletLines);
      setTotalLengthKm(lengthSum / 1000);
      setAvgSegmentLength(lengthSum / data.features.length);
      
      setLengthStats([
        { name: '<100m', count: bins.less100 },
        { name: '100-500m', count: bins.less500 },
        { name: '500-1km', count: bins.less1000 },
        { name: '1-5km', count: bins.less5000 },
        { name: '>5km', count: bins.more5000 }
      ]);
      
      setGeojsonLoaded(true);
    } catch (err) {
      console.error("Error loading spatial graph:", err);
      setErrorLoading(err.message || "Failed to download spatial database.");
    } finally {
      setLoadingGeoJson(false);
    }
  };

  const handleAddSimulationHistory = (record) => {
    setSimulationHistory(prev => [...prev, record]);
  };

  // Helper for lazy loading trigger when tabs require it
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if ((tabId === 'network' || tabId === 'simulation') && !geojsonLoaded) {
      handleLoadGeoJson();
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'network', label: 'Road Network', icon: Map },
    { id: 'resilience', label: 'Resilience Analysis', icon: ShieldAlert },
    { id: 'simulation', label: 'Disaster Simulation', icon: AlertTriangle },
    { id: 'reports', label: 'Reports', icon: FileText }
  ];

  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen w-screen bg-[#0a0a0f] text-white overflow-hidden dot-grid">
        
        {/* Top Header Bar (no-print) */}
        <header className="h-16 border-b border-cosmic-cyan/15 px-4 flex items-center justify-between z-50 bg-[#0a0a0f]/90 backdrop-filter backdrop-blur-md no-print shrink-0">
          <div className="flex items-center gap-3">
            {/* ISRO Badge Placeholder */}
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cosmic-cyan to-cosmic-magenta flex items-center justify-center p-[2px] shadow-cyan-glow">
              <div className="w-full h-full rounded-full bg-[#0a0a0f] flex items-center justify-center text-[10px] font-black text-cosmic-cyan">
                ISRO
              </div>
            </div>
            <div>
              <h1 className="text-sm md:text-base font-black tracking-widest text-white flex items-center gap-2">
                <span className="text-cosmic-cyan glow-cyan">ROUTE RESILIENCE</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cosmic-cyan/10 border border-cosmic-cyan/20 text-cosmic-cyan font-semibold font-sans tracking-wide">
                  COSMIC CORE | BAH 2026
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Bangalore city pulse badge */}
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded bg-[#00ff88]/10 border border-[#00ff88]/20 pulse-green text-[10px] text-cosmic-green font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-cosmic-green animate-ping" />
              BLR REGION ACTIVE
            </div>

            {/* Live Clock */}
            <div className="flex items-center gap-1.5 text-xs text-cosmic-textSecondary font-mono border-l border-white/10 pl-4">
              <Clock size={14} className="text-cosmic-cyan" />
              <span>{time.toLocaleTimeString()}</span>
            </div>
          </div>
        </header>

        {/* Workspace: Sidebar + Tab Container */}
        <div className="flex flex-1 overflow-hidden relative">
          
          {/* Left Sidebar Navigation (no-print) */}
          <aside
            className={`h-full border-r border-cosmic-cyan/10 bg-[#0a0a0f]/95 backdrop-filter backdrop-blur-md z-40 transition-all duration-300 flex flex-col justify-between no-print shrink-0 ${
              sidebarExpanded ? 'w-56' : 'w-16'
            }`}
          >
            <div className="flex flex-col py-4 gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id)}
                    className={`flex items-center gap-3.5 py-3 px-4 relative w-full text-left transition-all ${
                      isActive
                        ? 'text-cosmic-cyan font-bold border-l-2 border-cosmic-cyan bg-cosmic-cyan/5 glow-cyan'
                        : 'text-cosmic-textSecondary hover:text-white hover:bg-white/[0.02]'
                    }`}
                  >
                    <Icon size={18} className={isActive ? 'text-cosmic-cyan' : 'text-cosmic-textSecondary'} />
                    {sidebarExpanded && (
                      <span className="text-xs uppercase tracking-widest font-semibold transition-opacity duration-300">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Sidebar toggle button at bottom */}
            <div className="p-3 border-t border-white/5 flex justify-end">
              <button
                onClick={() => setSidebarExpanded(!sidebarExpanded)}
                className="p-1.5 rounded hover:bg-white/5 border border-white/5 text-cosmic-textSecondary hover:text-white transition-all"
              >
                {sidebarExpanded ? <ChevronLeft size={16} /> : <Menu size={16} />}
              </button>
            </div>
          </aside>

          {/* Tab Pages Body Viewport */}
          <main className="flex-grow p-6 overflow-y-auto min-w-0">
            {/* Error state notification if data fetch fails */}
            {errorLoading && (
              <div className="mb-6 p-4 bg-cosmic-red/10 border border-cosmic-red/30 rounded-lg text-xs text-cosmic-red flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} />
                  <span><strong>Data Error:</strong> {errorLoading}</span>
                </div>
                <button
                  onClick={handleLoadGeoJson}
                  className="px-3 py-1 bg-cosmic-red/20 hover:bg-cosmic-red/30 border border-cosmic-red/40 text-cosmic-red rounded font-bold transition-all uppercase text-[10px]"
                >
                  Retry Link
                </button>
              </div>
            )}

            {/* Tab Switching Render Switch */}
            {activeTab === 'dashboard' && (
              <DashboardTab
                deckRoads={deckRoads}
                loadingGeoJson={loadingGeoJson}
                loadProgress={loadProgress}
                onTriggerLoad={handleLoadGeoJson}
                geojsonLoaded={geojsonLoaded}
              />
            )}
            {activeTab === 'network' && (
              <RoadNetworkTab
                leafletRoads={leafletRoads}
                geojsonLoaded={geojsonLoaded}
                onTriggerLoad={handleLoadGeoJson}
                totalLengthKm={totalLengthKm}
                lengthStats={lengthStats}
              />
            )}
            {activeTab === 'resilience' && (
              <ResilienceAnalysisTab />
            )}
            {activeTab === 'simulation' && (
              <DisasterSimulationTab
                leafletRoads={leafletRoads}
                geojsonLoaded={geojsonLoaded}
                onTriggerLoad={handleLoadGeoJson}
                simulationHistory={simulationHistory}
                onAddHistory={handleAddSimulationHistory}
              />
            )}
            {activeTab === 'reports' && (
              <ReportsTab
                totalLengthKm={totalLengthKm}
                avgSegmentLength={avgSegmentLength}
                geojsonLoaded={geojsonLoaded}
              />
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
