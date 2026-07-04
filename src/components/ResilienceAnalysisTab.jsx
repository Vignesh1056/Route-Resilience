import React, { useState, useEffect, useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid } from 'recharts';
import { Shield, ChevronRight, Activity, Cpu } from 'lucide-react';
import metricsData from '../data/network_metrics.json';
import { CountUp } from './CountUp';

export default function ResilienceAnalysisTab() {
  const [gaugeOffset, setGaugeOffset] = useState(377);

  // Speedometer gauge path parameters
  // Total circumference of R=80 circle is 2 * PI * 80 = 502.65
  // A 270-degree arc has length 377. We animate dashoffset from 377 (0%) to 377 * (1 - 0.2652) = 277 (26.52%)
  useEffect(() => {
    const targetOffset = 377 * (1 - 0.265237);
    const timer = setTimeout(() => {
      setGaugeOffset(targetOffset);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Format ablation curve data from JSON
  const ablationData = useMemo(() => {
    return metricsData.removal_percentages.map((p, idx) => ({
      removal: Math.round(p),
      connectivity: metricsData.resilience_curve[idx]
    }));
  }, []);

  // Modeled fragmentation data representing active component counts
  const fragmentationData = useMemo(() => {
    return [
      { removal: '0%', components: 1838 },
      { removal: '4%', components: 2450 },
      { removal: '8%', components: 2790 },
      { removal: '12%', components: 2838 },
      { removal: '16%', components: 2320 },
      { removal: '24%', components: 1540 },
      { removal: '32%', components: 980 },
      { removal: '48%', components: 430 },
      { removal: '72%', components: 180 },
      { removal: '96%', components: 48 }
    ];
  }, []);

  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      {/* Top Hero Metric Gauge */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-center justify-around gap-6 relative overflow-hidden border-cosmic-red/20">
        
        {/* Speedometer Arc Gauge */}
        <div className="relative w-48 h-48 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-225" viewBox="0 0 200 200">
            {/* Background track (270 degrees) */}
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="transparent"
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth="12"
              strokeDasharray="377 502"
              strokeLinecap="round"
            />
            {/* Red Alert Zone boundary (0% to 50% resilience) */}
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="transparent"
              stroke="rgba(255, 51, 51, 0.2)"
              strokeWidth="12"
              strokeDasharray="188.5 502"
              strokeLinecap="round"
            />
            {/* Animated gauge value */}
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="transparent"
              stroke="url(#resilienceGradient)"
              strokeWidth="12"
              strokeDasharray="377 502"
              strokeDashoffset={gaugeOffset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 1.8s cubic-bezier(0.1, 0.8, 0.2, 1)' }}
            />
            <defs>
              <linearGradient id="resilienceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ff3333" />
                <stop offset="70%" stopColor="#ff6b00" />
                <stop offset="100%" stopColor="#00f5ff" />
              </linearGradient>
            </defs>
          </svg>

          {/* Absolute Center Stats */}
          <div className="absolute inset-0 flex flex-col items-center justify-center mt-3 text-center">
            <span className="text-[10px] text-cosmic-textSecondary uppercase tracking-widest font-semibold">Resilience</span>
            <span className="text-3xl font-extrabold font-mono text-cosmic-red glow-red leading-none mt-1">
              0.2652
            </span>
            <div className="flex items-center gap-1 mt-1 text-[10px] text-cosmic-red font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-cosmic-red animate-ping" />
              26.52% INDEX
            </div>
          </div>
        </div>

        {/* Global Assessment Description */}
        <div className="flex-grow max-w-xl text-center md:text-left space-y-2">
          <div className="text-xs text-cosmic-textSecondary uppercase tracking-widest font-bold flex items-center justify-center md:justify-start gap-1">
            <Shield size={14} className="text-cosmic-red" />
            Global Vulnerability Status
          </div>
          <h2 className="text-2xl font-black text-white tracking-wide glow-red">
            STATUS: CRITICALLY VULNERABLE
          </h2>
          <p className="text-xs text-cosmic-textSecondary leading-relaxed">
            Infrastructure connectivity scores are currently below the critical threshold of <span className="text-white font-semibold">0.70</span>. 
            The system exhibits high centralization, rendering it exceptionally susceptible to targeted failures. 
            Bypass routing index: <span className="text-cosmic-red font-mono font-bold">0.13 (SEVERE)</span>.
          </p>
          <div className="flex flex-wrap gap-2 justify-center md:justify-start pt-1 font-mono text-[9px] font-bold">
            <span className="px-2 py-0.5 rounded bg-cosmic-red/10 border border-cosmic-red/20 text-cosmic-red">
              GRID INTEGRITY: 26.5%
            </span>
            <span className="px-2 py-0.5 rounded bg-cosmic-orange/10 border border-cosmic-orange/20 text-cosmic-orange">
              BYPASS CAP: 18.2%
            </span>
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-cosmic-textSecondary">
              HEALED INCLUSION: 0.48%
            </span>
          </div>
        </div>
      </div>

      {/* Middle Row - 3 Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[400px]">
        {/* Panel 1: Ablation Curve Area Chart (5 columns) */}
        <div className="lg:col-span-5 glass-card p-4 flex flex-col justify-between h-full overflow-hidden">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-red flex items-center gap-1.5 mb-1">
              <Activity size={14} />
              Ablation Curve
            </h4>
            <p className="text-[10px] text-cosmic-textSecondary">
              Targeted Junction Ablation vs Grid Integrity (Connectivity)
            </p>
          </div>
          
          <div className="flex-grow w-full h-[250px] mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ablationData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                <defs>
                  <linearGradient id="ablationGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ff3333" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#ff3333" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="removal" stroke="#8892a4" fontSize={9} unit="%" />
                <YAxis stroke="#8892a4" fontSize={9} domain={[0, 1]} />
                <Tooltip
                  contentStyle={{
                    background: '#0a0a0f',
                    border: '1px solid rgba(255, 51, 51, 0.3)',
                    borderRadius: '4px',
                    color: 'white',
                    fontSize: '11px',
                    fontFamily: 'monospace'
                  }}
                />
                <ReferenceLine x={4} stroke="#ff6b00" strokeDasharray="3 3" label={{ value: '4%', fill: '#ff6b00', fontSize: 9, position: 'top' }} />
                <ReferenceLine x={12} stroke="#ff3333" strokeDasharray="3 3" label={{ value: '12%', fill: '#ff3333', fontSize: 9, position: 'top' }} />
                <Area
                  type="monotone"
                  dataKey="connectivity"
                  stroke="#ff3333"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#ablationGlow)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Panel 2: Critical Threshold Cards (3 columns) */}
        <div className="lg:col-span-3 flex flex-col justify-between h-full gap-3">
          <div className="px-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-orange flex items-center gap-1.5 mb-1">
              <Cpu size={14} />
              Critical Thresholds
            </h4>
            <p className="text-[10px] text-cosmic-textSecondary">
              Connectivity loss under node failure
            </p>
          </div>

          <div className="flex-grow flex flex-col justify-between gap-2.5">
            {[
              { percentage: "4% Node Removal", impact: "57.6% Connectivity Loss", border: "border-cosmic-orange/30", color: "text-cosmic-orange" },
              { percentage: "12% Node Removal", impact: "71.6% Connectivity Loss", border: "border-cosmic-red/30", color: "text-cosmic-red" },
              { percentage: "52% Node Removal", impact: "75.8% Connectivity Loss", border: "border-cosmic-red/20", color: "text-cosmic-red opacity-80" },
              { percentage: "96% Node Removal", impact: "99.98% Connectivity Loss", border: "border-white/10", color: "text-cosmic-textSecondary" }
            ].map((card, i) => (
              <div
                key={i}
                className={`glass-card p-3 border-l-4 border-l-cosmic-red flex flex-col justify-center flex-grow transition-all hover:translate-x-1 duration-200`}
                style={{ borderColor: card.borderColor }}
              >
                <div className="text-[10px] font-bold text-white uppercase tracking-wider">
                  {card.percentage}
                </div>
                <div className={`text-sm font-bold font-mono mt-1 ${card.color}`}>
                  {card.impact}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Panel 3: Network Fragmentation Chart (4 columns) */}
        <div className="lg:col-span-4 glass-card p-4 flex flex-col justify-between h-full overflow-hidden">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-orange flex items-center gap-1.5 mb-1">
              <Activity size={14} />
              Fragmentation Index
            </h4>
            <p className="text-[10px] text-cosmic-textSecondary">
              Active Disconnected Sub-networks vs Removal %
            </p>
          </div>

          <div className="flex-grow w-full h-[250px] mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fragmentationData} margin={{ top: 10, right: 5, left: -15, bottom: 5 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="removal" stroke="#8892a4" fontSize={9} />
                <YAxis stroke="#8892a4" fontSize={9} />
                <Tooltip
                  contentStyle={{
                    background: '#0a0a0f',
                    border: '1px solid rgba(255, 107, 0, 0.3)',
                    borderRadius: '4px',
                    color: 'white',
                    fontSize: '11px',
                    fontFamily: 'monospace'
                  }}
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                />
                <Bar dataKey="components" fill="#ff6b00" radius={[2, 2, 0, 0]} className="hover:fill-cosmic-orange" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Summary Interpretation Panel */}
      <div className="glass-card p-5 border-cosmic-cyan/15">
        <h4 className="text-xs font-bold uppercase tracking-wider text-cosmic-cyan flex items-center gap-1.5 mb-3 border-b border-white/5 pb-2">
          <ChevronRight size={14} className="animate-pulse" />
          Critical Vulnerability Interpretation
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-10 gap-6 text-xs leading-relaxed">
          {/* Detailed Paragraph (6 columns) */}
          <div className="md:col-span-6 text-cosmic-textSecondary space-y-3">
            <p>
              The Bangalore urban road network displays high vulnerability with a global Resilience Index of <span className="text-white font-bold font-mono">0.2652</span>. 
              Under targeted junction failure—such as gridlocks caused by heavy rain flooding or localized infrastructural damage—the system degrades rapidly. 
              The deletion of a mere <span className="text-cosmic-red font-bold font-mono">4%</span> of gatekeeper nodes triggers an immediate <span className="text-cosmic-red font-bold font-mono">57.6% drop</span> in connectivity, indicating severe scale-free dependencies.
            </p>
            <p>
              Beyond the <span className="text-cosmic-orange font-bold font-mono">12% ablation point</span>, connectivity loss reaches <span className="text-cosmic-red font-bold">71.6%</span>, and the network fragments into over 2,800 isolated sub-networks. This complete structural breakdown leaves major business districts and technology hubs (such as Electronic City and Whitefield) completely isolated from the urban core.
            </p>
          </div>

          {/* Key Findings Bullet Cards (4 columns) */}
          <div className="md:col-span-4 flex flex-col justify-around gap-2 bg-white/[0.01] p-3 rounded-lg border border-white/5">
            <h5 className="text-[10px] font-bold text-white uppercase tracking-widest mb-1">Key Assessment Findings</h5>
            {[
              "5 junctions control 18%+ of all network paths",
              "Majority connectivity collapse occurs at <15% failure",
              "1,086 MST-healed links provide partial redundancy (+8%)",
              "Immediate bypass routing recommended for Silk Board & Hebbal"
            ].map((finding, idx) => (
              <div key={idx} className="flex gap-2 items-start text-[11px] text-cosmic-textSecondary">
                <span className="text-cosmic-cyan shrink-0">→</span>
                <span>{finding}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
