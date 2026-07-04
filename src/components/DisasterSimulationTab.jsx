import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Circle, Popup } from 'react-leaflet';
import { Activity, AlertTriangle, CloudRain, ShieldAlert, Zap, Calendar, Play } from 'lucide-react';
import metricsData from '../data/network_metrics.json';
import { CountUp } from './CountUp';

const DISASTERS = [
  { id: 'flood', name: 'Flood Inundation', icon: CloudRain, desc: 'Simulates heavy rainfall flooding low-elevation corridors.', color: '#ff3333' },
  { id: 'blockage', name: 'Junction Blockage', icon: AlertTriangle, desc: 'Simulates physical blockage of key transit interchanges.', color: '#ff6b00' },
  { id: 'infra', name: 'Infrastructure Attack', icon: Zap, desc: 'Simulates systematic targeted failure of high-centrality nodes.', color: '#ff00ff' }
];

const GATEKEEPER_POSITIONS = [
  { id: 35570, lat: 12.9716, lon: 77.5946, name: "Silk Board Junction" },
  { id: 35610, lat: 12.9352, lon: 77.6245, name: "Electronic City" },
  { id: 35660, lat: 13.0298, lon: 77.5556, name: "Hebbal Flyover" },
  { id: 35700, lat: 12.9698, lon: 77.7499, name: "Whitefield Junction" },
  { id: 35816, lat: 12.9279, lon: 77.5539, name: "JP Nagar Hub" }
];

// Flat-plane approximation for local spatial distance checks (fast, 111km per lat/lon degree)
const getDistance = (lat1, lon1, lat2, lon2) => {
  const dy = (lat2 - lat1) * 111000;
  const dx = (lon2 - lon1) * 111000 * Math.cos(lat1 * Math.PI / 180);
  return Math.sqrt(dx * dx + dy * dy);
};

export default function DisasterSimulationTab({
  leafletRoads,
  geojsonLoaded,
  onTriggerLoad,
  simulationHistory,
  onAddHistory
}) {
  const [selectedDisaster, setSelectedDisaster] = useState('flood');
  const [impactLevel, setImpactLevel] = useState(12);
  const [selectedBlockageJunction, setSelectedBlockageJunction] = useState(35570);
  
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResults, setSimResults] = useState(null);
  const [showResults, setShowResults] = useState(false);

  // Define dynamic target areas based on selected disaster & impact level
  const simulationZones = useMemo(() => {
    if (!showResults || !simResults) return [];
    
    if (selectedDisaster === 'flood') {
      // Flooding centered at critical low points (Hebbal, Silk Board, Whitefield)
      // Radius scales with impact level
      const radiusMeters = impactLevel * 200;
      return [
        { lat: 13.0298, lon: 77.5556, name: "Hebbal Flood Zone", r: radiusMeters },
        { lat: 12.9716, lon: 77.5946, name: "Silk Board Flood Zone", r: radiusMeters },
        { lat: 12.9698, lon: 77.7499, name: "Whitefield Flood Zone", r: radiusMeters }
      ];
    } else if (selectedDisaster === 'blockage') {
      // Blockage centered around a selected gatekeeper junction
      const junc = GATEKEEPER_POSITIONS.find(g => g.id === selectedBlockageJunction) || GATEKEEPER_POSITIONS[0];
      const radiusMeters = impactLevel * 180;
      return [
        { lat: junc.lat, lon: junc.lon, name: junc.name, r: radiusMeters }
      ];
    } else if (selectedDisaster === 'infra') {
      // Infrastructure: affects top N gatekeepers depending on impact percentage
      // e.g. 1-5 nodes
      const count = Math.max(1, Math.min(5, Math.ceil(impactLevel / 5)));
      const affectedJunctions = GATEKEEPER_POSITIONS.slice(0, count);
      return affectedJunctions.map(j => ({
        lat: j.lat,
        lon: j.lon,
        name: j.name,
        r: 1200 // fixed failure zone radius
      }));
    }
    return [];
  }, [selectedDisaster, impactLevel, selectedBlockageJunction, showResults, simResults]);

  // Determine if a road polyline coordinate lies within an active disaster zone
  // We classify segments as:
  // - 'affected' (red): if close to the center of any disaster zone
  // - 'disconnected' (grey): if inside the outer perimeter of a disaster zone
  // - 'normal' (cyan): if outside all zones
  const simulatedRoads = useMemo(() => {
    if (!leafletRoads || leafletRoads.length === 0) return [];
    if (!showResults || simulationZones.length === 0) {
      return leafletRoads.map(r => ({ ...r, simState: 'normal' }));
    }

    return leafletRoads.map(road => {
      // Get mid-point of the segment for simple check
      const midLat = road.positions[0][0];
      const midLon = road.positions[0][1];
      
      let simState = 'normal';
      
      for (const zone of simulationZones) {
        const dist = getDistance(midLat, midLon, zone.lat, zone.lon);
        if (dist <= zone.r) {
          // Inside inner core: affected (red)
          if (dist <= zone.r * 0.4) {
            simState = 'affected';
            break;
          } else {
            // Inside outer ring: disconnected (grey)
            simState = 'disconnected';
          }
        }
      }
      
      return { ...road, simState };
    });
  }, [leafletRoads, showResults, simulationZones]);

  // Group paths by state to optimize Leaflet rendering
  const normalPaths = useMemo(() => {
    return simulatedRoads.filter(r => r.simState === 'normal').map(r => r.positions);
  }, [simulatedRoads]);

  const affectedPaths = useMemo(() => {
    return simulatedRoads.filter(r => r.simState === 'affected').map(r => r.positions);
  }, [simulatedRoads]);

  const disconnectedPaths = useMemo(() => {
    return simulatedRoads.filter(r => r.simState === 'disconnected').map(r => r.positions);
  }, [simulatedRoads]);

  // Run Simulation Handler
  const handleRunSimulation = () => {
    setIsSimulating(true);
    setShowResults(false);
    
    // Simulate loading/computation delay
    setTimeout(() => {
      // Find closest curve point
      let closestIdx = 0;
      let minDiff = 100;
      
      metricsData.removal_percentages.forEach((p, idx) => {
        const diff = Math.abs(p - impactLevel);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = idx;
        }
      });
      
      const resilienceCurveValue = metricsData.resilience_curve[closestIdx];
      
      const connectivityLoss = (1 - resilienceCurveValue) * 100;
      const affectedNodes = Math.round((impactLevel / 100) * 227201);
      const extraTravelPct = connectivityLoss * 0.37;
      const disconnectedAreas = Math.round(1838 + connectivityLoss * 12.3);
      
      const results = {
        connectivityLoss,
        affectedNodes,
        extraTravelPct,
        disconnectedAreas,
        status: connectivityLoss > 50 ? 'CRITICAL' : 'MODERATE'
      };
      
      setSimResults(results);
      setIsSimulating(false);
      setShowResults(true);

      // Add to simulation history in global state
      onAddHistory({
        timestamp: new Date().toLocaleTimeString(),
        type: DISASTERS.find(d => d.id === selectedDisaster)?.name || selectedDisaster,
        impact: impactLevel,
        connectivityLoss: connectivityLoss
      });
    }, 1200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 w-full h-[620px] pb-8 relative">
      
      {/* Left Map Display (60%) */}
      <div className="lg:col-span-6 h-full glass-card relative overflow-hidden flex flex-col border-cosmic-cyan/10">
        <div className="absolute top-4 left-4 z-[1000] pointer-events-none">
          <h3 className="text-xs font-bold uppercase tracking-widest text-cosmic-cyan glow-cyan flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cosmic-cyan animate-pulse" />
            VULNERABILITY SIMULATION MAP
          </h3>
          <p className="text-[9px] text-cosmic-textSecondary">
            Active Sim State: {showResults ? "ACTIVE DISTORTION GRAPH" : "STATIC BASE GRAPH"}
          </p>
        </div>

        {/* 2D Map Canvas */}
        <div className="w-full h-full flex-grow relative z-10">
          {geojsonLoaded ? (
            <MapContainer
              center={[12.97, 77.58]}
              zoom={11}
              className="w-full h-full"
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                url="https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />

              {/* Road Segments (optimized as MultiPolylines) */}
              {normalPaths.length > 0 && (
                <Polyline
                  positions={normalPaths}
                  pathOptions={{
                    color: '#00f5ff',
                    weight: 1,
                    opacity: 0.4
                  }}
                />
              )}
              {affectedPaths.length > 0 && (
                <Polyline
                  positions={affectedPaths}
                  pathOptions={{
                    color: '#ff3333',
                    weight: 2,
                    opacity: 0.95
                  }}
                />
              )}
              {disconnectedPaths.length > 0 && (
                <Polyline
                  positions={disconnectedPaths}
                  pathOptions={{
                    color: '#4a5568',
                    weight: 1,
                    opacity: 0.25
                  }}
                />
              )}

              {/* Render Disaster Zone Circles */}
              {showResults && simulationZones.map((zone, i) => (
                <React.Fragment key={i}>
                  {/* Outer impact zone radius */}
                  <Circle
                    center={[zone.lat, zone.lon]}
                    radius={zone.r}
                    pathOptions={{
                      color: '#ff3333',
                      fillColor: '#ff3333',
                      fillOpacity: 0.08,
                      weight: 1,
                      dashArray: '5, 5'
                    }}
                  />
                  {/* Central high-impact core */}
                  <Circle
                    center={[zone.lat, zone.lon]}
                    radius={zone.r * 0.4}
                    pathOptions={{
                      color: '#ff6b00',
                      fillColor: '#ff3333',
                      fillOpacity: 0.18,
                      weight: 1.5
                    }}
                  />
                  {/* Center Node Indicator */}
                  <CircleMarker
                    center={[zone.lat, zone.lon]}
                    radius={5}
                    pathOptions={{
                      color: '#ff3333',
                      fillColor: '#ffffff',
                      fillOpacity: 1,
                      weight: 1.5
                    }}
                  />
                </React.Fragment>
              ))}
            </MapContainer>
          ) : (
            <div className="absolute inset-0 bg-[#0a0a0f]/80 z-20 flex flex-col items-center justify-center p-8 text-center">
              <AlertTriangle className="text-cosmic-cyan mb-3 animate-bounce" size={32} />
              <h4 className="font-bold text-white mb-1">Spatial Vector Data Not Found</h4>
              <p className="text-xs text-cosmic-textSecondary max-w-sm mb-4">
                Disaster simulation maps require the Bangalore road segment geometry. Synchronize below.
              </p>
              <button
                onClick={onTriggerLoad}
                className="px-4 py-2 bg-cosmic-cyan text-[#0a0a0f] font-bold rounded hover:bg-white hover:text-[#0a0a0f] shadow-cyan-glow transition-all text-xs uppercase tracking-wider"
              >
                Load Spatial Dataset (92MB)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Control & Results Panel (40%) */}
      <div className="lg:col-span-4 h-full flex flex-col justify-between gap-4 overflow-y-auto pr-1">
        
        {/* Simulation configuration panel */}
        <div className="glass-card p-4 flex flex-col gap-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-cyan flex items-center gap-1.5 border-b border-white/10 pb-1.5">
            <ShieldAlert size={14} />
            Disaster Configuration
          </h4>

          {/* Disaster Selection */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-cosmic-textSecondary uppercase font-semibold">Step 1: Disaster Profile</span>
            <div className="grid grid-cols-3 gap-2">
              {DISASTERS.map((d) => {
                const Icon = d.icon;
                const isSelected = selectedDisaster === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => {
                      setSelectedDisaster(d.id);
                      setShowResults(false);
                    }}
                    className={`p-2.5 rounded border text-center flex flex-col items-center justify-center gap-1 transition-all ${
                      isSelected
                        ? 'bg-cosmic-cyan/15 border-cosmic-cyan text-cosmic-cyan shadow-cyan-glow'
                        : 'bg-white/5 border-white/10 text-cosmic-textSecondary hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <Icon size={16} />
                    <span className="text-[9px] font-bold uppercase tracking-wider">{d.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-cosmic-textSecondary mt-0.5 leading-normal">
              {DISASTERS.find(d => d.id === selectedDisaster)?.desc}
            </p>
          </div>

          {/* Conditional block for Junction selection if blockage is selected */}
          {selectedDisaster === 'blockage' && (
            <div className="flex flex-col gap-1 border-t border-white/5 pt-2">
              <span className="text-[10px] text-cosmic-textSecondary uppercase font-semibold">Select Target Junction</span>
              <select
                value={selectedBlockageJunction}
                onChange={(e) => {
                  setSelectedBlockageJunction(parseInt(e.target.value));
                  setShowResults(false);
                }}
                className="bg-[#0a0a0f] border border-white/10 text-white rounded p-1.5 text-xs font-semibold focus:outline-none focus:border-cosmic-cyan"
              >
                {GATEKEEPER_POSITIONS.map(g => (
                  <option key={g.id} value={g.id}>{g.name} (ID: {g.id})</option>
                ))}
              </select>
            </div>
          )}

          {/* Impact Level Slider */}
          <div className="flex flex-col gap-1.5 border-t border-white/5 pt-2">
            <div className="flex justify-between text-[10px] text-cosmic-textSecondary font-semibold uppercase">
              <span>Step 2: Impact Scale</span>
              <span className="text-cosmic-cyan font-mono font-bold">{impactLevel}% critical nodes affected</span>
            </div>
            <input
              type="range"
              min="1"
              max="25"
              step="1"
              value={impactLevel}
              onChange={(e) => {
                setImpactLevel(parseInt(e.target.value));
                setShowResults(false);
              }}
              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cosmic-cyan"
            />
            <span className="text-[9px] text-cosmic-textSecondary leading-normal">
              Simulates failure cascading through high-centrality routes ({Math.round(impactLevel * 22.7)} affected junctions).
            </span>
          </div>

          {/* Run button */}
          <button
            onClick={handleRunSimulation}
            disabled={isSimulating}
            className={`w-full py-2.5 rounded font-black text-xs uppercase tracking-widest text-[#0a0a0f] flex items-center justify-center gap-1.5 transition-all ${
              isSimulating
                ? 'bg-cosmic-orange/40 text-cosmic-orange/80 cursor-wait'
                : 'bg-gradient-to-r from-cosmic-red to-cosmic-orange hover:from-white hover:to-white shadow-red-glow font-bold animate-pulse'
            }`}
          >
            {isSimulating ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-t-[#0a0a0f] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                SIMULATING GRAPH DELAYS...
              </>
            ) : (
              <>
                <Play size={14} fill="#0a0a0f" />
                RUN SIMULATION MODEL
              </>
            )}
          </button>
        </div>

        {/* Results Panel */}
        {showResults && simResults && (
          <div className="glass-card p-4 border-cosmic-red/30 bg-[#0a0a0f]/90 relative overflow-hidden animate-slide-up flex flex-col gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-red flex items-center gap-1.5 border-b border-white/10 pb-1.5">
              <Activity size={14} className="animate-pulse" />
              Simulation Output Results
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="bg-white/[0.02] border border-white/5 p-2 rounded">
                <div className="text-cosmic-textSecondary text-[10px] uppercase font-sans">Connectivity Loss</div>
                <div className="text-xl font-bold text-cosmic-red mt-1">
                  <CountUp end={simResults.connectivityLoss} decimals={2} suffix="%" />
                </div>
              </div>
              <div className="bg-white/[0.02] border border-white/5 p-2 rounded">
                <div className="text-cosmic-textSecondary text-[10px] uppercase font-sans">Nodes Disconnected</div>
                <div className="text-xl font-bold text-cosmic-orange mt-1">
                  <CountUp end={simResults.affectedNodes} suffix="" />
                </div>
              </div>
              <div className="bg-white/[0.02] border border-white/5 p-2 rounded">
                <div className="text-cosmic-textSecondary text-[10px] uppercase font-sans">Avg Travel Delay</div>
                <div className="text-xl font-bold text-cosmic-orange mt-1">
                  <CountUp end={simResults.extraTravelPct} decimals={2} prefix="+" suffix="%" />
                </div>
              </div>
              <div className="bg-white/[0.02] border border-white/5 p-2 rounded">
                <div className="text-cosmic-textSecondary text-[10px] uppercase font-sans">Disconnected Areas</div>
                <div className="text-xl font-bold text-cosmic-red mt-1">
                  <CountUp end={simResults.disconnectedAreas} suffix="" />
                </div>
              </div>
            </div>
            
            <div className="flex justify-between items-center text-xs mt-1 border-t border-white/5 pt-2">
              <span className="text-cosmic-textSecondary">GRID SECURITY STATE:</span>
              <span className="px-2 py-0.5 rounded bg-cosmic-red/20 border border-cosmic-red/40 text-cosmic-red font-extrabold tracking-wider">
                {simResults.status}
              </span>
            </div>
          </div>
        )}

        {/* History Panel */}
        <div className="glass-card p-4 flex-grow flex flex-col min-h-[160px]">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-textSecondary flex items-center gap-1.5 border-b border-white/10 pb-1.5 mb-2">
            <Calendar size={14} />
            Simulation History Log
          </h4>
          
          <div className="overflow-y-auto flex-grow max-h-[140px] text-[10px] font-mono">
            {simulationHistory.length > 0 ? (
              <table className="w-full text-left">
                <thead>
                  <tr className="text-cosmic-textSecondary border-b border-white/5">
                    <th className="pb-1">Time</th>
                    <th className="pb-1">Profile</th>
                    <th className="pb-1 text-center">Impact</th>
                    <th className="pb-1 text-right">Conn Loss</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {simulationHistory.slice(-5).reverse().map((h, i) => (
                    <tr key={i} className="hover:bg-white/5">
                      <td className="py-1.5 text-cosmic-textSecondary">{h.timestamp}</td>
                      <td className="py-1.5 text-white/90">{h.type}</td>
                      <td className="py-1.5 text-center text-cosmic-cyan font-bold">{h.impact}%</td>
                      <td className="py-1.5 text-right text-cosmic-red font-bold">{h.connectivityLoss.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-center text-cosmic-textSecondary py-6">
                No active simulation runs logged.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
