import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Map, { Source, Layer, NavigationControl, useMap } from 'react-map-gl/maplibre';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Activity, ShieldAlert, Award, Star, Info, X, RefreshCw } from 'lucide-react';
import { CountUp } from './CountUp';

const GATEKEEPER_POSITIONS = [
  { id: 35570, lat: 12.9716, lon: 77.5946, name: "Silk Board Junction", score: 0.0002144 },
  { id: 35610, lat: 12.9352, lon: 77.6245, name: "Electronic City", score: 0.0002144 },
  { id: 35660, lat: 13.0298, lon: 77.5556, name: "Hebbal Flyover", score: 0.0002144 },
  { id: 35700, lat: 12.9698, lon: 77.7499, name: "Whitefield Junction", score: 0.0002144 },
  { id: 35816, lat: 12.9279, lon: 77.5539, name: "JP Nagar Hub", score: 0.0002144 }
];

const RISK_DATA = [
  { name: 'High Risk', value: 18, color: '#ff3333' },
  { name: 'Medium Risk', value: 37, color: '#ff6b00' },
  { name: 'Low Risk', value: 45, color: '#00ff88' }
];

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
const DEFAULT_LAT = 12.97;
const DEFAULT_LON = 77.58;
const DEFAULT_ZOOM = 11;

/* ── Helper: convert display data roads in [lon,lat] to a GeoJSON FeatureCollection ── */
function roadsToGeoJSON(deckRoads) {
  if (!deckRoads || deckRoads.length === 0) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: deckRoads.map((r, i) => ({
      type: 'Feature',
      id: i,
      properties: { isHealed: r.isHealed ? 1 : 0, length: r.length, stroke: r.stroke || 'unknown' },
      geometry: { type: 'LineString', coordinates: r.path }
    }))
  };
}

/* ── Imperative fly-to controller ─────────────────────────────────── */
function FlyToController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (!target || !map || typeof map.flyTo !== 'function') return;
    map.flyTo({
      center: [target.lon, target.lat],
      zoom: 13.5,
      duration: 1800,
    });
  }, [target, map]);
  return null;
}

/* ── Imperative click controller for gatekeeper nodes ─────────────── */
function GatekeeperClickController({ onNodeClick }) {
  const map = useMap();
  const ref = useRef(onNodeClick);
  ref.current = onNodeClick;

  useEffect(() => {
    if (!map || typeof map.on !== 'function') return;
    const handler = (e) => {
      const features = map.queryRenderedFeatures(e.point, {
        layers: ['gatekeeper-pulse-layer']
      });
      if (features.length > 0) {
        ref.current(features[0].properties);
      } else {
        ref.current(null);
      }
    };
    map.on('click', handler);
    return () => { if (typeof map.off === 'function') map.off('click', handler); };
  }, [map]);
  return null;
}

/* ── Main component ──────────────────────────────────────────────── */
export default function DashboardTab({
  deckRoads,
  loadingGeoJson,
  loadProgress,
  onTriggerLoad,
  geojsonLoaded
}) {
  const [selectedGatekeeper, setSelectedGatekeeper] = useState(null);
  const [hoveredGatekeeper, setHoveredGatekeeper] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);

  /* Gatekeeper node details derived from clicked feature */
  const gatekeeperDetails = useMemo(() => {
    if (!selectedGatekeeper) return null;
    const pos = GATEKEEPER_POSITIONS.find(g => g.id == selectedGatekeeper.id);
    if (!pos) return null;
    return { ...pos, centrality: selectedGatekeeper.score || pos.score };
  }, [selectedGatekeeper]);

  const handleNodeClick = useCallback((props) => {
    if (props && props.id) {
      const pos = GATEKEEPER_POSITIONS.find(g => g.id == props.id);
      if (pos) setFlyTarget(pos);
      setSelectedGatekeeper(props);
      setIsInteracting(true);
    } else {
      setSelectedGatekeeper(null);
      setFlyTarget(null);
    }
  }, []);

  const handleResetMap = useCallback(() => {
    setFlyTarget(null);
    setSelectedGatekeeper(null);
    setResetTrigger(t => t + 1);
    setIsInteracting(false);
  }, []);

  const handleMove = useCallback(({ viewState }) => setIsInteracting(true), []);
  const handleMouseDown = useCallback(() => setIsInteracting(true), []);
  const handleInteractionEnd = useCallback(() => {
    const timer = setTimeout(() => setIsInteracting(false), 6000);
    return () => clearTimeout(timer);
  }, []);

  /* Compiled MapLibre data sources */
  const roadsGeoJSON = useMemo(() => roadsToGeoJSON(geojsonLoaded ? deckRoads : []), [deckRoads, geojsonLoaded]);
  const gatekeepersGeoJSON = useMemo(() => ({
    type: 'FeatureCollection',
    features: GATEKEEPER_POSITIONS.map(gk => ({
      type: 'Feature',
      id: gk.id,
      properties: gk,
      geometry: { type: 'Point', coordinates: [gk.lon, gk.lat] }
    }))
  }), []);

  /* Auto-resume interaction timeout */
  useEffect(() => {
    if (!isInteracting) return;
    const timer = setTimeout(() => setIsInteracting(false), 6000);
    return () => clearTimeout(timer);
  }, [isInteracting]);

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-8">

      {/* 6 Metric Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Road Segments", val: 224967, color: "text-cosmic-cyan", border: "rgba(0, 245, 255, 0.15)", suffix: "" },
          { label: "Network Nodes", val: 227201, color: "text-cosmic-cyan", border: "rgba(0, 245, 255, 0.15)", suffix: "" },
          { label: "Healed Links", val: 1086, color: "text-cosmic-magenta", border: "rgba(255, 0, 255, 0.15)", suffix: "" },
          { label: "Resilience Index", val: 0.2652, color: "text-cosmic-red font-bold animate-pulse glow-red", border: "rgba(255, 51, 51, 0.2)", suffix: "", decimals: 4, warning: "CRITICAL" },
          { label: "Critical Nodes", val: 5, color: "text-cosmic-orange", border: "rgba(255, 107, 0, 0.15)", suffix: "" },
          { label: "Avg Segment Len", val: 847, color: "text-cosmic-cyan", border: "rgba(0, 245, 255, 0.15)", suffix: "m" }
        ].map((item, idx) => (
          <div
            key={idx}
            className="glass-card p-4 flex flex-col justify-between relative overflow-hidden group"
            style={{ borderColor: item.border }}
          >
            <div className="text-xs text-cosmic-textSecondary font-semibold uppercase tracking-wider">
              {item.label}
            </div>
            <div className="flex items-baseline mt-2 justify-between">
              <span className={`text-2xl font-bold font-mono ${item.color}`}>
                <CountUp end={item.val} decimals={item.decimals || 0} suffix={item.suffix} />
              </span>
              {item.warning && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-cosmic-red/20 text-cosmic-red font-bold tracking-wider">
                  {item.warning}
                </span>
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          </div>
        ))}
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 h-[550px]">

        {/* Left Map (6 columns) */}
        <div className="lg:col-span-6 glass-card relative overflow-hidden flex flex-col h-full">
          <div className="absolute top-4 left-4 z-[1000] pointer-events-none flex flex-col gap-1">
            <h3 className="text-sm font-bold tracking-widest text-cosmic-cyan glow-cyan flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cosmic-cyan animate-ping" />
              BANGALORE URBAN SPATIAL NODE
            </h3>
            <p className="text-[10px] text-cosmic-textSecondary">
              MapLibre GL | CARTO Dark Matter Basemap | Bangalore Region
            </p>
          </div>

          <div className="absolute top-4 right-4 z-[1000] flex gap-2">
            {!geojsonLoaded && !loadingGeoJson && (
              <button
                onClick={onTriggerLoad}
                className="px-3 py-1.5 bg-cosmic-cyan/15 hover:bg-cosmic-cyan/25 border border-cosmic-cyan/30 text-cosmic-cyan text-xs font-bold rounded shadow-cyan-glow transition-all"
              >
                INITIALIZE NEURAL LINK (92MB)
              </button>
            )}
            <button
              onClick={handleResetMap}
              className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded transition-all flex items-center gap-1"
            >
              <RefreshCw size={12} /> Reset View
            </button>
          </div>

          {/* MapLibre Map */}
          <div className="w-full h-full flex-grow relative z-10">
            <Map
              style={{ width: '100%', height: '100%' }}
              mapStyle={MAP_STYLE}
              initialViewState={{
                longitude: DEFAULT_LON,
                latitude: DEFAULT_LAT,
                zoom: DEFAULT_ZOOM
              }}
              onMove={handleMove}
              onMouseDown={handleMouseDown}
              onInteractionEnd={handleInteractionEnd}
              attributionControl={true}
            >
              <NavigationControl position="top-right" />
              <FlyToController target={flyTarget} />
              <GatekeeperClickController onNodeClick={handleNodeClick} />

              {/* Road segments: color by healed vs normal */}
              <Source type="geojson" data={roadsGeoJSON}>
                <Layer
                  id="dashboard-normal-roads"
                  type="line"
                  paint={{
                    'line-color': ['case', ['==', ['get', 'isHealed'], 1], '#ff00ff', '#00f5ff'],
                    'line-width': ['case', ['==', ['get', 'isHealed'], 1], 3, 1],
                    'line-opacity': ['case', ['==', ['get', 'isHealed'], 1], 0.9, 0.35]
                  }}
                  filter={['==', ['get', 'isHealed'], 0]}
                />
                <Layer
                  id="dashboard-healed-roads"
                  type="line"
                  paint={{
                    'line-color': '#ff00ff',
                    'line-width': 3,
                    'line-opacity': 0.9,
                    'line-dasharray': [3, 2]
                  }}
                  filter={['==', ['get', 'isHealed'], 1]}
                />
              </Source>

              {/* Gatekeeper node pulses */}
              <Source type="geojson" data={gatekeepersGeoJSON}>
                <Layer
                  id="gatekeeper-aura-layer"
                  type="circle"
                  paint={{
                    'circle-radius': 18,
                    'circle-color': 'rgba(255, 107, 0, 0.06)',
                    'circle-stroke-width': 1,
                    'circle-stroke-color': 'rgba(255, 107, 0, 0.25)',
                    'circle-stroke-dasharray': [4, 3]
                  }}
                  filter={['==', ['get', 'id'], ['literal', gatekeeperDetails?.id ?? -1]]}
                />
                <Layer
                  id="gatekeeper-pulse-layer"
                  type="circle"
                  paint={{
                    'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 6, 15, 14],
                    'circle-color': '#ff6b00',
                    'circle-opacity': 0.85,
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#ff3333'
                  }}
                />
              </Source>

              {/* Selected gatekeeper popup */}
              {gatekeeperDetails && (
                <Popup
                  longitude={gatekeeperDetails.lon}
                  latitude={gatekeeperDetails.lat}
                  anchor="bottom"
                  closeButton={true}
                  closeOnClick={false}
                  maxWidth="220px"
                >
                  <div className="text-[11px] space-y-1">
                    <div className="font-bold text-cosmic-orange uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-cosmic-orange animate-ping" />
                      Gatekeeper Junction
                    </div>
                    <div className="font-bold text-white text-sm">{gatekeeperDetails.name}</div>
                    <div className="text-[#8892a4]">
                      Node ID: <span className="text-white font-mono">{gatekeeperDetails.id}</span>
                    </div>
                    <div className="text-[#8892a4]">
                      Centrality: <span className="text-cosmic-cyan font-mono">{gatekeeperDetails.centrality?.toFixed(7)}</span>
                    </div>
                    <span className="inline-block px-1.5 py-0.5 rounded bg-cosmic-red/20 text-cosmic-red font-bold text-[9px] mt-1">
                      CRITICAL · Affects 18% of paths
                    </span>
                  </div>
                </Popup>
              )}
            </Map>
          </div>

          {/* Lazy loading splash */}
          {loadingGeoJson && (
            <div className="absolute inset-0 bg-[#0a0a0f]/90 z-[2000] flex flex-col items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-full border-4 border-t-cosmic-cyan border-r-cosmic-magenta border-b-transparent border-l-transparent animate-spin" />
              <div className="text-center">
                <h4 className="font-bold text-cosmic-cyan uppercase tracking-widest glow-cyan">Synchronizing Road Graph</h4>
                <p className="text-xs text-cosmic-textSecondary mt-1">Downloading Spatial Topology Vector Data (92.4 MB)</p>
                <div className="w-48 bg-white/5 h-1.5 rounded-full overflow-hidden mt-3 mx-auto border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-cosmic-cyan to-cosmic-magenta transition-all duration-300"
                    style={{ width: `${loadProgress}%` }}
                  />
                </div>
                <p className="text-[10px] text-cosmic-cyan mt-1 font-mono">{Math.round(loadProgress)}% COMPLETE</p>
              </div>
            </div>
          )}

          {/* Pre-load prompt */}
          {!geojsonLoaded && !loadingGeoJson && (
            <div className="absolute inset-0 z-[1500] flex flex-col items-center justify-center p-8 bg-[#0a0a0f]/40 pointer-events-none">
              <div className="glass-card p-6 border-cosmic-cyan/20 bg-[#0a0a0f]/80 pointer-events-auto max-w-sm text-center">
                <Info className="mx-auto text-cosmic-cyan mb-2" size={24} />
                <h4 className="font-bold text-white mb-1">Load Bangalore Road Network</h4>
                <p className="text-[11px] text-cosmic-textSecondary mb-4">
                  The spatial database contains 224,967 street edges. Click below to download and render.
                </p>
                <button
                  onClick={onTriggerLoad}
                  className="px-4 py-2 w-full bg-cosmic-cyan text-[#0a0a0f] font-bold rounded hover:bg-white hover:text-[#0a0a0f] shadow-cyan-glow transition-all text-xs uppercase tracking-wider"
                >
                  Sync Spatial Graph
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right stacked panels (4 columns) */}
        <div className="lg:col-span-4 flex flex-col justify-between h-full gap-4">

          {/* Top 5 Gatekeeper Junctions table */}
          <div className="glass-card p-4 flex-grow flex flex-col justify-between overflow-hidden">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-orange flex items-center gap-1.5 mb-2.5">
              <Activity size={14} /> Gatekeeper Junctions
            </h4>
            <div className="overflow-x-auto flex-grow">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-cosmic-textSecondary">
                    <th className="pb-1 font-semibold">Rank</th>
                    <th className="pb-1 font-semibold">Node ID</th>
                    <th className="pb-1 font-semibold">Location</th>
                    <th className="pb-1 font-semibold text-right">Centrality</th>
                    <th className="pb-1 font-semibold text-right">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {GATEKEEPER_POSITIONS.map((gk, idx) => (
                    <tr
                      key={gk.id}
                      onClick={() => {
                        setFlyTarget(gk);
                        setSelectedGatekeeper({ id: gk.id, score: gk.score });
                        setIsInteracting(true);
                      }}
                      className="hover:bg-white/5 cursor-pointer transition-colors group"
                    >
                      <td className="py-2 text-white font-bold">{idx + 1}</td>
                      <td className="py-2 text-cosmic-cyan group-hover:underline">{gk.id}</td>
                      <td className="py-2 text-white/90 font-sans">{gk.name}</td>
                      <td className="py-2 text-cosmic-textSecondary text-right">{gk.score.toFixed(6)}</td>
                      <td className="py-2 text-right">
                        <span className="px-1.5 py-0.5 rounded bg-cosmic-red/10 border border-cosmic-red/20 text-cosmic-red text-[9px] font-bold">
                          HIGH
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Donut + Network Health */}
          <div className="glass-card p-4 flex flex-col justify-between h-[230px]">
            <div className="flex justify-between items-center mb-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-cyan flex items-center gap-1.5">
                <ShieldAlert size={14} /> Risk Distribution
              </h4>
              <span className="text-[10px] text-cosmic-textSecondary uppercase font-semibold">5 Critical Focus Zones</span>
            </div>

            <div className="flex items-center justify-between flex-grow h-[120px] relative">
              <div className="w-[50%] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={RISK_DATA}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={45}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {RISK_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(10,10,15,0.8)" strokeWidth={1} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#0a0a0f',
                        border: '1px solid rgba(0, 245, 255, 0.2)',
                        borderRadius: '4px',
                        color: 'white',
                        fontSize: '11px',
                        fontFamily: 'monospace'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="w-[50%] space-y-1.5 text-xs pl-2">
                {RISK_DATA.map((r, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <span className="flex items-center gap-1.5 text-cosmic-textSecondary">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                      {r.name}
                    </span>
                    <span className="font-bold text-white font-mono">{r.value}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Network Health bar */}
            <div className="border-t border-white/5 pt-2.5">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-cosmic-textSecondary uppercase tracking-wider">Network Integrity</span>
                <span className="text-cosmic-red font-bold font-mono">26.52% Resilience</span>
              </div>
              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-cosmic-red via-cosmic-orange to-cosmic-cyan shadow-red-glow"
                  style={{ width: '26.52%' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row - 3 Stat Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Panel 1 */}
        <div className="glass-card p-4 border-cosmic-red/25 relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div className="text-xs text-cosmic-textSecondary uppercase tracking-wider font-semibold">
              Network Status
            </div>
            <span className="px-2 py-0.5 rounded bg-cosmic-red/20 text-cosmic-red text-[10px] font-bold tracking-wider uppercase pulse-critical glow-red border border-cosmic-red/30">
              CRITICAL
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 text-xs border-t border-white/5 pt-3">
            <div>
              <div className="text-cosmic-textSecondary">Connected Comp.</div>
              <div className="text-xl font-bold font-mono text-white mt-1">1,838</div>
            </div>
            <div>
              <div className="text-cosmic-textSecondary">Largest Comp.</div>
              <div className="text-xl font-bold font-mono text-white mt-1">68.4%</div>
            </div>
          </div>
        </div>

        {/* Panel 2 */}
        <div className="glass-card p-4 border-cosmic-magenta/25 flex flex-col justify-between">
          <div className="text-xs text-cosmic-textSecondary uppercase tracking-wider font-semibold">
            Healing Coverage
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <div>
              <div className="text-cosmic-textSecondary">MST Links Added</div>
              <div className="text-lg font-bold font-mono text-cosmic-magenta mt-0.5">1,086</div>
            </div>
            <div>
              <div className="text-cosmic-textSecondary">Gap Reduction</div>
              <div className="text-lg font-bold font-mono text-cosmic-magenta mt-0.5">26.3%</div>
            </div>
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-cosmic-magenta to-cosmic-cyan shadow-magenta-glow"
              style={{ width: '26.3%' }}
            />
          </div>
        </div>

        {/* Panel 3 */}
        <div className="glass-card p-4 border-cosmic-orange/25 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div className="text-xs text-cosmic-textSecondary uppercase tracking-wider font-semibold">
              Infrastructure Score
            </div>
            <div className="flex text-cosmic-orange">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  fill={i < 1 ? "#ff6b00" : "transparent"}
                  className={i === 1 ? "opacity-30" : ""}
                />
              ))}
              <span className="text-[10px] text-cosmic-orange ml-1 font-bold font-mono">1.3 / 5</span>
            </div>
          </div>
          <div className="mt-2 border-t border-white/5 pt-2">
            <div className="text-[11px] text-cosmic-textSecondary uppercase">Vulnerability Level</div>
            <div className="text-xs font-bold text-cosmic-red uppercase tracking-wider mt-0.5">SEVERE SYSTEMIC WEAKNESS</div>
          </div>
          <div className="text-[10px] bg-cosmic-orange/15 border border-cosmic-orange/30 p-1.5 rounded text-cosmic-orange font-bold text-center mt-2 flex items-center justify-center gap-1">
            <Award size={12} />
            Immediate bypass route planning required.
          </div>
        </div>
      </div>
    </div>
  );
}
