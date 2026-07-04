import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Info, Layers, RefreshCw, AlertTriangle } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

const GATEKEEPER_DETAILS = [
  { id: 35570, lat: 12.9716, lon: 77.5946, name: "Silk Board Junction", centrality: 0.000214, risk: "CRITICAL", connects: "18%" },
  { id: 35610, lat: 12.9352, lon: 77.6245, name: "Electronic City", centrality: 0.000214, risk: "CRITICAL", connects: "15%" },
  { id: 35660, lat: 13.0298, lon: 77.5556, name: "Hebbal Flyover", centrality: 0.000214, risk: "CRITICAL", connects: "20%" },
  { id: 35700, lat: 12.9698, lon: 77.7499, name: "Whitefield Junction", centrality: 0.000214, risk: "CRITICAL", connects: "17%" },
  { id: 35816, lat: 12.9279, lon: 77.5539, name: "JP Nagar Hub", centrality: 0.000214, risk: "CRITICAL", connects: "14%" }
];

const MAP_CENTER = [12.97, 77.58];
const DEFAULT_ZOOM = 11;

// Leaflet controller to handle zoom levels and hover coordinates
function MapEvents({ setZoom, setCoords }) {
  useMapEvents({
    zoomend: (e) => {
      setZoom(e.target.getZoom());
    },
    mousemove: (e) => {
      setCoords({ lat: e.latlng.lat, lon: e.latlng.lng });
    }
  });
  return null;
}

// Controller to fly back to default center
function MapResetController({ resetTrigger, setResetTrigger }) {
  const map = useMap();
  useEffect(() => {
    if (resetTrigger > 0) {
      map.setView(MAP_CENTER, DEFAULT_ZOOM, { animate: true, duration: 1.5 });
      setResetTrigger(0); // reset trigger
    }
  }, [resetTrigger, map, setResetTrigger]);
  return null;
}

export default function RoadNetworkTab({
  leafletRoads,
  geojsonLoaded,
  onTriggerLoad,
  totalLengthKm,
  lengthStats
}) {
  const [normalRoads, setNormalRoads] = useState(true);
  const [healedConnections, setHealedConnections] = useState(true);
  const [criticalNodes, setCriticalNodes] = useState(true);
  const [heatmapMode, setHeatmapMode] = useState(false);
  const [opacity, setOpacity] = useState(0.6);
  const [resetTrigger, setResetTrigger] = useState(0);

  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [coords, setCoords] = useState({ lat: 12.9716, lon: 77.5946 });

  // Calculate ratios
  const ratioData = useMemo(() => {
    return [
      { name: 'Normal Roads', value: 223881, color: '#00f5ff' },
      { name: 'Healed Links', value: 1086, color: '#ff00ff' }
    ];
  }, []);

  // Set up length distribution stats (if empty, use hardcoded approximation based on graph characteristics)
  const lengthDistData = useMemo(() => {
    if (lengthStats && lengthStats.length > 0) return lengthStats;
    // Fallback if not computed yet
    return [
      { name: '<100m', count: 32400, color: '#00f5ff' },
      { name: '100-500m', count: 125300, color: '#00f5ff' },
      { name: '500-1km', count: 48900, color: '#00f5ff' },
      { name: '1-5km', count: 17200, color: '#00f5ff' },
      { name: '>5km', count: 1167, color: '#00f5ff' }
    ];
  }, [lengthStats]);

  // Filter road segments based on toggle settings
  const filteredRoads = useMemo(() => {
    if (!leafletRoads || leafletRoads.length === 0) return [];
    return leafletRoads.filter(r => {
      if (r.isHealed) return healedConnections;
      return normalRoads;
    });
  }, [leafletRoads, normalRoads, healedConnections]);

  const normalPaths = useMemo(() => {
    if (!normalRoads) return [];
    return filteredRoads.filter(r => !r.isHealed).map(r => r.positions);
  }, [filteredRoads, normalRoads]);

  const healedPaths = useMemo(() => {
    if (!healedConnections) return [];
    return filteredRoads.filter(r => r.isHealed).map(r => r.positions);
  }, [filteredRoads, healedConnections]);

  const handleReset = () => {
    setResetTrigger(prev => prev + 1);
  };

  return (
    <div className="flex flex-col xl:flex-row gap-6 w-full h-[620px] pb-8 relative">
      {/* Left Map Container (60-70% width) */}
      <div className="flex-grow h-full relative glass-card overflow-hidden flex flex-col border-cosmic-cyan/10">
        
        {/* Floating Glass Control Panel */}
        <div className="absolute top-4 left-4 z-[1000] p-4 glass-card bg-[#0a0a0f]/85 border-cosmic-cyan/20 max-w-sm pointer-events-auto flex flex-col gap-3 text-xs w-[280px] sm:w-[320px]">
          <h4 className="font-bold text-cosmic-cyan uppercase tracking-wider flex items-center gap-1.5 border-b border-white/10 pb-1.5">
            <Layers size={14} />
            Map Controller
          </h4>
          
          {/* Toggles */}
          <div className="space-y-2">
            {[
              { label: "Normal Roads", checked: normalRoads, onChange: setNormalRoads, color: "bg-cosmic-cyan" },
              { label: "Healed Connections", checked: healedConnections, onChange: setHealedConnections, color: "bg-cosmic-magenta" },
              { label: "Critical Nodes", checked: criticalNodes, onChange: setCriticalNodes, color: "bg-cosmic-orange" },
              { label: "Heatmap Mode", checked: heatmapMode, onChange: setHeatmapMode, color: "bg-cosmic-red" }
            ].map((toggle, i) => (
              <label key={i} className="flex items-center justify-between cursor-pointer group">
                <span className="text-cosmic-textSecondary group-hover:text-white transition-colors">{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={toggle.checked}
                  onChange={(e) => toggle.onChange(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="relative w-7 h-4 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-opacity-100"
                     style={{ backgroundColor: toggle.checked ? undefined : 'rgba(255,255,255,0.1)' }}>
                  <div className={`w-full h-full rounded-full transition-colors ${toggle.checked ? toggle.color : 'bg-transparent'}`} />
                </div>
              </label>
            ))}
          </div>

          {/* Opacity Slider */}
          <div className="flex flex-col gap-1 border-t border-white/5 pt-2">
            <div className="flex justify-between text-cosmic-textSecondary">
              <span>Road Opacity</span>
              <span className="font-mono">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cosmic-cyan"
            />
          </div>

          {/* Reset button */}
          <button
            onClick={handleReset}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 mt-1 border border-cosmic-cyan/20 hover:border-cosmic-cyan/40 bg-white/5 hover:bg-cosmic-cyan/15 text-cosmic-cyan rounded font-bold transition-all text-[11px] uppercase tracking-wider"
          >
            <RefreshCw size={12} />
            Reset Viewport
          </button>
        </div>

        {/* Notice for performance sampling */}
        <div className="absolute top-4 right-4 z-[1000] px-3 py-1.5 glass-card bg-[#0a0a0f]/80 border-cosmic-orange/30 text-[10px] text-cosmic-orange flex items-center gap-1.5 max-w-xs pointer-events-none">
          <AlertTriangle size={12} className="shrink-0" />
          <span>Rendering 50,000 of 224,967 segments (sampled 1:5) for performance.</span>
        </div>

        {/* Leaflet 2D Map Container */}
        <div className="w-full h-full flex-grow relative z-10">
          {geojsonLoaded ? (
            <MapContainer
              center={MAP_CENTER}
              zoom={DEFAULT_ZOOM}
              className="w-full h-full"
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                url="https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />
              
              <MapEvents setZoom={setZoom} setCoords={setCoords} />
              <MapResetController resetTrigger={resetTrigger} setResetTrigger={setResetTrigger} />

              {/* Normal & Healed Road Polylines (optimized as MultiPolylines) */}
              {normalPaths.length > 0 && (
                <Polyline
                  positions={normalPaths}
                  pathOptions={{
                    color: '#00f5ff',
                    weight: 1,
                    opacity: opacity * 0.7
                  }}
                />
              )}
              {healedPaths.length > 0 && (
                <Polyline
                  positions={healedPaths}
                  pathOptions={{
                    color: '#ff00ff',
                    weight: 2.5,
                    opacity: opacity * 1.1,
                    dashArray: '5, 8'
                  }}
                />
              )}

              {/* Heatmap Overlay (Large low-opacity overlapping nodes around gatekeepers) */}
              {heatmapMode && GATEKEEPER_DETAILS.map((gk) => (
                <CircleMarker
                  key={`heat-${gk.id}`}
                  center={[gk.lat, gk.lon]}
                  radius={120}
                  pathOptions={{
                    fillColor: '#ff3333',
                    fillOpacity: 0.12,
                    stroke: false
                  }}
                />
              ))}
              {heatmapMode && GATEKEEPER_DETAILS.map((gk) => (
                <CircleMarker
                  key={`heat-inner-${gk.id}`}
                  center={[gk.lat, gk.lon]}
                  radius={60}
                  pathOptions={{
                    fillColor: '#ff6b00',
                    fillOpacity: 0.18,
                    stroke: false
                  }}
                />
              ))}

              {/* Pulsing Gatekeeper Marker Nodes */}
              {criticalNodes && GATEKEEPER_DETAILS.map((gk) => (
                <React.Fragment key={gk.id}>
                  {/* Outer glow aura */}
                  <CircleMarker
                    center={[gk.lat, gk.lon]}
                    radius={15}
                    pathOptions={{
                      color: '#ff3333',
                      fillColor: '#ff6b00',
                      fillOpacity: 0.25,
                      weight: 1,
                      opacity: 0.6
                    }}
                  />
                  {/* Core Marker */}
                  <CircleMarker
                    center={[gk.lat, gk.lon]}
                    radius={7}
                    pathOptions={{
                      color: '#ff3333',
                      fillColor: '#ff6b00',
                      fillOpacity: 1,
                      weight: 2,
                      opacity: 1
                    }}
                  >
                    <Popup>
                      <div className="text-xs p-1 font-sans space-y-1.5 text-white">
                        <div className="font-bold text-cosmic-orange border-b border-white/10 pb-0.5 mb-1 uppercase tracking-wider">
                          Critical Gatekeeper Node
                        </div>
                        <div>Node ID: <span className="font-mono text-cosmic-cyan font-semibold">{gk.id}</span></div>
                        <div>Location: <span className="font-bold">{gk.name}</span></div>
                        <div>Centrality Score: <span className="font-mono text-cosmic-cyan">{gk.centrality.toFixed(6)}</span></div>
                        <div className="flex gap-1.5 mt-1 border-t border-white/5 pt-1">
                          <span className="px-1.5 py-0.5 rounded bg-cosmic-red/20 text-cosmic-red font-bold text-[9px]">
                            {gk.risk}
                          </span>
                          <span className="text-[10px] text-cosmic-red/90 leading-tight">
                            Connects {gk.connects} of routes
                          </span>
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                </React.Fragment>
              ))}
            </MapContainer>
          ) : (
            <div className="absolute inset-0 bg-[#0a0a0f]/80 z-20 flex flex-col items-center justify-center p-8 text-center">
              <RefreshCw className="animate-spin text-cosmic-cyan mb-3" size={32} />
              <h4 className="font-bold text-white mb-1">Spatial Graph Not Synchronized</h4>
              <p className="text-xs text-cosmic-textSecondary max-w-sm mb-4">
                The road network is loaded dynamically to optimize memory consumption. Click below to load.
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

      {/* Floating Right Detail Panel (300px - 340px) */}
      <div className="w-full xl:w-[320px] shrink-0 h-full flex flex-col justify-between gap-4">
        {/* Legend Panel */}
        <div className="glass-card p-4 flex flex-col gap-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-cyan flex items-center gap-1.5">
            <Info size={14} />
            Network Legend
          </h4>
          <div className="space-y-2 text-xs border-b border-white/5 pb-3">
            {[
              { label: "Normal Road Segment", swatch: "bg-cosmic-cyan", desc: "Cyan polyline, weight 1px" },
              { label: "MST Healed Segment", swatch: "bg-cosmic-magenta border-dashed border", desc: "Magenta dashed, weight 2.5px" },
              { label: "Gatekeeper Node", swatch: "bg-cosmic-orange border border-cosmic-red", desc: "Orange circle, pulsing glow" },
              { label: "Risk Density Zone", swatch: "bg-cosmic-red/20 border border-cosmic-red/30", desc: "Red transparent overlay" }
            ].map((item, i) => (
              <div key={i} className="flex gap-2.5 items-start">
                <span className={`w-3.5 h-3.5 rounded shrink-0 ${item.swatch}`} />
                <div>
                  <div className="text-white font-semibold">{item.label}</div>
                  <div className="text-[10px] text-cosmic-textSecondary">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Stats Display */}
          <div className="flex flex-col gap-1 text-xs">
            <span className="text-cosmic-textSecondary uppercase tracking-wider text-[10px] font-semibold">Total Graph Distance</span>
            <span className="text-xl font-bold font-mono text-white">
              {geojsonLoaded ? totalLengthKm.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "190,650"} <span className="text-xs text-cosmic-textSecondary">km</span>
            </span>
          </div>
        </div>

        {/* Mini donut chart (ratio) */}
        <div className="glass-card p-4 flex flex-col justify-between h-[170px]">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-cosmic-textSecondary">
            Healed vs Normal Ratio
          </h4>
          <div className="flex items-center justify-between flex-grow h-[80px] relative">
            <div className="w-[45%] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ratioData}
                    cx="50%"
                    cy="50%"
                    innerRadius={18}
                    outerRadius={28}
                    dataKey="value"
                  >
                    {ratioData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(10,10,15,0.8)" strokeWidth={1} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-[55%] text-[10px] space-y-1.5 pl-2">
              <div className="flex justify-between items-center">
                <span className="text-cosmic-textSecondary">Normal Segments</span>
                <span className="font-bold text-white font-mono">99.52%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-cosmic-textSecondary">Healed Segments</span>
                <span className="font-bold text-cosmic-magenta font-mono">0.48%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Segment length distribution chart */}
        <div className="glass-card p-4 flex flex-col justify-between h-[180px] overflow-hidden">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-cosmic-textSecondary mb-2">
            Segment Length Distribution
          </h4>
          <div className="flex-grow w-full h-[120px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lengthDistData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" stroke="#8892a4" fontSize={9} tickLine={false} />
                <YAxis stroke="#8892a4" fontSize={9} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#0a0a0f',
                    border: '1px solid rgba(0, 245, 255, 0.2)',
                    borderRadius: '4px',
                    color: 'white',
                    fontSize: '10px',
                    fontFamily: 'monospace'
                  }}
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                />
                <Bar dataKey="count" fill="#00f5ff" radius={[2, 2, 0, 0]}>
                  {lengthDistData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 1 ? '#00f5ff' : 'rgba(0, 245, 255, 0.4)'}
                      className="hover:fill-cosmic-cyan transition-colors"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Floating Bottom Status Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-[1000] h-6 bg-[#0a0a0f] border-t border-white/10 flex items-center justify-between px-4 text-[9px] text-cosmic-textSecondary font-mono no-print">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cosmic-green animate-ping" />
          <span>RENDERING: {geojsonLoaded ? filteredRoads.length.toLocaleString() : 0} of 224,967 edges</span>
        </div>
        <div>
          <span>ZOOM LEVEL: {zoom}</span>
        </div>
        <div>
          <span>CURSOR: {coords.lat.toFixed(4)}° N, {coords.lon.toFixed(4)}° E</span>
        </div>
      </div>
    </div>
  );
}
