import { useState } from 'react';
import Map, { NavigationControl } from 'react-map-gl/maplibre';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Network, Unlink, GitMerge } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';

const MAP_STYLE  = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const DEFAULT_LAT  = 12.97;
const DEFAULT_LON  = 77.58;
const DEFAULT_ZOOM = 11;

const VIEWS = [
  { id: 'base',      label: 'Base Map',        icon: Network,   color: 'text-cosmic-cyan',    activeBg: 'bg-cosmic-cyan/10 border-cosmic-cyan/40',       dot: 'bg-cosmic-cyan',    desc: 'Raw OSM basemap · No vector overlay' },
  { id: 'extracted', label: 'Extracted Roads',  icon: Unlink,    color: 'text-yellow-400',     activeBg: 'bg-yellow-400/10 border-yellow-400/40',         dot: 'bg-yellow-400',     desc: 'ML-predicted road segments · 21,309 detected chains · Partial coverage expected' },
  { id: 'healed',    label: 'Healed Network',   icon: GitMerge,  color: 'text-cosmic-magenta', activeBg: 'bg-cosmic-magenta/10 border-cosmic-magenta/40', dot: 'bg-cosmic-magenta', desc: 'MST bridging applied · 262 healing links injected · Cyan = original · Magenta = healed' },
];

export default function RoadNetworkTab({ totalLengthKm, lengthStats }) {
  const [view, setView]     = useState('base');
  const [zoom, setZoom]     = useState(DEFAULT_ZOOM);
  const [coords, setCoords] = useState({ lat: DEFAULT_LAT, lon: DEFAULT_LON });
  const [mapKey, setMapKey] = useState(0);

  const activeView = VIEWS.find(v => v.id === view);

  const ratioData = [
    { name: 'Normal', value: 21047, color: '#00f5ff' },
    { name: 'Healed', value: 262,   color: '#ff00ff' },
  ];

  const lengthDistData = lengthStats?.length > 0 ? lengthStats : [
    { name: '<100m',    count: 32400  },
    { name: '100-500m', count: 125300 },
    { name: '500-1km',  count: 48900  },
    { name: '1-5km',    count: 17200  },
    { name: '>5km',     count: 1167   },
  ];

  return (
    <div className="flex flex-col gap-4 w-full pb-8">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cosmic-cyan animate-ping" />
            Road Network Analysis
          </h2>
          <p className="text-[11px] text-cosmic-textSecondary mt-0.5 ml-4">
            Bangalore Urban Graph · 224,967 edges · 227,201 nodes
          </p>
        </div>
        <div className="flex gap-2">
          {VIEWS.map((v) => {
            const Icon = v.icon;
            const isActive = view === v.id;
            return (
              <button key={v.id} onClick={() => { setView(v.id); setMapKey(k => k + 1); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider transition-all ${
                  isActive ? `${v.activeBg} ${v.color} shadow-sm` : 'border-white/10 text-cosmic-textSecondary hover:text-white hover:border-white/20 bg-white/[0.02]'
                }`}>
                <Icon size={13} />
                {v.label}
                {isActive && <span className={`w-1.5 h-1.5 rounded-full ${v.dot} animate-pulse`} />}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${activeView.activeBg} text-[11px] ${activeView.color} font-semibold`}>
        <span className={`w-1.5 h-1.5 rounded-full ${activeView.dot}`} />
        {activeView.desc}
      </div>

      <div className="flex flex-col xl:flex-row gap-4 h-[540px]">

        <div className="flex-grow h-full relative glass-card overflow-hidden border-white/5">
          <Map
            key={mapKey}
            style={{ width: '100%', height: '100%' }}
            mapStyle={MAP_STYLE}
            initialViewState={{ longitude: DEFAULT_LON, latitude: DEFAULT_LAT, zoom: DEFAULT_ZOOM }}
            onMove={({ viewState }) => setZoom(viewState.zoom)}
            onMouseMove={({ lngLat }) => setCoords({ lat: lngLat.lat, lon: lngLat.lng })}
            attributionControl={false}
          >
            <NavigationControl position="top-right" />
          </Map>

          <div className="absolute bottom-0 left-0 right-0 h-6 bg-[#0a0a0f]/90 border-t border-white/5 flex items-center justify-between px-3 text-[9px] text-cosmic-textSecondary font-mono z-10">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cosmic-green animate-ping" />
              21,309 CHAINS · 224,967 RAW EDGES
            </div>
            <span>ZOOM {zoom.toFixed(1)}</span>
            <span>{coords.lat.toFixed(4)}°N  {coords.lon.toFixed(4)}°E</span>
          </div>
        </div>

        <div className="w-full xl:w-[280px] shrink-0 flex flex-col gap-4 h-full">

          <div className="glass-card p-4 flex flex-col gap-3">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-cosmic-textSecondary">Layer Legend</h4>
            <div className="space-y-3">
              {[
                { line: 'border-white/30',        label: 'OSM Base Roads',     sub: 'View ①' },
                { line: 'border-yellow-400',       label: 'Extracted Topology', sub: 'View ② · 21,309 chains' },
                { line: 'border-cosmic-cyan',      label: 'Normal Segments',    sub: 'View ③ · 21,047 chains' },
                { line: 'border-cosmic-magenta',   label: 'MST Healed Links',   sub: 'View ③ · 262 bridges' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className={`w-6 h-[2px] border-t-2 ${item.line} shrink-0`} />
                  <div>
                    <div className="text-xs text-white font-semibold">{item.label}</div>
                    <div className="text-[10px] text-cosmic-textSecondary">{item.sub}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-white/5 pt-3">
              <div className="text-[10px] text-cosmic-textSecondary uppercase tracking-wider">Total Distance</div>
              <div className="text-2xl font-black font-mono text-white mt-0.5">
                {totalLengthKm ? totalLengthKm.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '190,650'}
                <span className="text-xs text-cosmic-textSecondary font-normal ml-1">km</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-4 flex flex-col gap-2 h-[150px]">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-cosmic-textSecondary">Healed vs Normal</h4>
            <div className="flex items-center flex-grow gap-2">
              <div className="w-[45%] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={ratioData} cx="50%" cy="50%" innerRadius={20} outerRadius={32} dataKey="value">
                      {ratioData.map((e, i) => <Cell key={i} fill={e.color} stroke="rgba(10,10,15,0.8)" strokeWidth={1} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2 text-[10px]">
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cosmic-cyan" /><span className="text-cosmic-textSecondary">Normal <span className="text-white font-bold font-mono ml-1">98.77%</span></span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cosmic-magenta" /><span className="text-cosmic-textSecondary">Healed <span className="text-cosmic-magenta font-bold font-mono ml-1">1.23%</span></span></div>
              </div>
            </div>
          </div>

          <div className="glass-card p-4 flex flex-col flex-grow overflow-hidden">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-cosmic-textSecondary mb-2">Length Distribution</h4>
            <div className="flex-grow">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lengthDistData} margin={{ top: 4, right: 4, left: -22, bottom: 4 }}>
                  <XAxis dataKey="name" stroke="#8892a4" fontSize={8} tickLine={false} />
                  <YAxis stroke="#8892a4" fontSize={8} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid rgba(0,245,255,0.2)', borderRadius: '4px', color: 'white', fontSize: '10px', fontFamily: 'monospace' }} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                    {lengthDistData.map((_, i) => <Cell key={i} fill={i === 1 ? '#00f5ff' : 'rgba(0,245,255,0.35)'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
