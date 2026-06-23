import { useRef, useState } from 'react';
import cityIntelligence from '@/data/cityIntelligence.json';

// ─── Bengaluru Map Coordinate Space ─────────────────────────────────
// Real-world bounds: lat [12.85 – 13.15], lon [77.45 – 77.75]
// SVG viewport: 800 × 640
const LAT_MIN = 12.85, LAT_MAX = 13.15;
const LON_MIN = 77.45, LON_MAX = 77.75;
const W = 800, H = 640;

function latToY(lat: number): number {
  return H - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * H;
}
function lonToX(lon: number): number {
  return ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * W;
}

// ─── Key Corridors ───────────────────────────────────────────────────
const CORRIDORS = [
  {
    name: 'Outer Ring Road',
    path: 'M 120,540 C 180,520 260,500 340,490 C 420,480 500,470 580,460 C 640,452 700,440 750,420',
    stress: 0.38,
  },
  {
    name: 'Mysore Road',
    path: 'M 60,580 L 200,500 L 340,430 L 450,370',
    stress: 0.41,
  },
  {
    name: 'Hosur Road',
    path: 'M 400,600 L 430,520 L 450,440 L 460,370 L 470,300',
    stress: 0.37,
  },
  {
    name: 'Bellary Road',
    path: 'M 370,80 L 380,160 L 385,240 L 390,320 L 400,380',
    stress: 0.34,
  },
  {
    name: 'Old Madras Road',
    path: 'M 700,350 L 620,370 L 550,370 L 470,365 L 400,360',
    stress: 0.38,
  },
  {
    name: 'Tumkur Road',
    path: 'M 120,150 L 200,220 L 280,290 L 350,340 L 400,370',
    stress: 0.33,
  },
  {
    name: 'Bannerghata Road',
    path: 'M 380,600 L 385,520 L 395,440 L 410,380',
    stress: 0.33,
  },
  {
    name: 'Airport Road',
    path: 'M 480,70 L 475,160 L 470,250 L 465,320 L 460,370',
    stress: 0.36,
  },
  // Secondary roads for richer map
  {
    name: 'MG Road',
    path: 'M 380,370 L 440,360 L 500,355 L 560,350',
    stress: 0.40,
  },
  {
    name: 'Richmond Road',
    path: 'M 400,370 L 420,430 L 440,490',
    stress: 0.35,
  },
  {
    name: 'Sarjapur Road',
    path: 'M 500,470 L 520,530 L 540,590 L 555,620',
    stress: 0.36,
  },
  {
    name: 'Residency Road',
    path: 'M 390,370 L 420,350 L 460,340 L 490,335',
    stress: 0.32,
  },
];

// ─── City Zones (major areas) ────────────────────────────────────────
const ZONES = [
  { name: 'Koramangala',    lat: 12.934, lon: 77.624, color: '#2563EB' },
  { name: 'Indiranagar',    lat: 12.971, lon: 77.641, color: '#2563EB' },
  { name: 'Whitefield',     lat: 12.968, lon: 77.751, color: '#7C3AED' },
  { name: 'Central',        lat: 12.979, lon: 77.591, color: '#2563EB' },
  { name: 'Yeshwanthpura',  lat: 13.027, lon: 77.538, color: '#2563EB' },
  { name: 'Banashankari',   lat: 12.924, lon: 77.552, color: '#2563EB' },
  { name: 'Hebbal',         lat: 13.040, lon: 77.597, color: '#2563EB' },
  { name: 'Electronic City',lat: 12.841, lon: 77.676, color: '#2563EB' },
];

const SECONDARY_ROADS = ['MG Road', 'Richmond Road', 'Sarjapur Road', 'Residency Road'];

interface Props {
  selectedEventId: string | null;
  onZoneClick: (name: string) => void;
  activeSimulations: string[];
  role: string;
  theme?: 'dark' | 'light';
  markers?: { lat: number; lon: number; label: string; icon?: React.ComponentType<any>; color?: string }[];
}

// Human-readable traffic labels (no raw ML output)
function trafficLabel(stress: number, simClosed: boolean): string {
  if (simClosed) return 'Road Closed';
  if (stress > 0.40) return 'Heavy Traffic';
  if (stress > 0.35) return 'Moderate Traffic';
  return 'Clear';
}

export default function CityMap({ selectedEventId, onZoneClick, activeSimulations, role, theme = 'light', markers }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  const [hoveredCorr, setHoveredCorr] = useState<string | null>(null);

  const hotspots = (cityIntelligence.hotspotZones || []).slice(0, 12);

  function corridorStatus(c: (typeof CORRIDORS)[0]) {
    if (activeSimulations.includes('road_closure') && c.stress > 0.38) return 'CLOSED';
    if (activeSimulations.includes('heavy_rain') && c.stress > 0.35) return 'CONGESTED';
    return c.stress > 0.40 ? 'CONGESTED' : 'NORMAL';
  }

  function corridorStroke(c: (typeof CORRIDORS)[0]): string {
    const st = corridorStatus(c);
    if (st === 'CLOSED') return '#EF4444';
    if (st === 'CONGESTED') return '#F59E0B';
    if (c.stress > 0.40) return '#EF4444';
    if (c.stress > 0.35) return '#F59E0B';
    return '#22C55E';
  }

  const bgColor = theme === 'light' ? '#EFF6FF' : '#0a1628';
  const roadBase = theme === 'light' ? '#CBD5E1' : '#1e3a5f';
  const labelBg  = theme === 'light' ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.85)';
  const labelText = theme === 'light' ? '#1e40af' : '#93c5fd';

  const accentColorMap: Record<string, string> = {
    police: '#2563EB',
    citizen: '#2563EB',
    flipkart: '#7C3AED',
    emergency: '#EF4444',
  };
  const accentColor = accentColorMap[role] || '#2563EB';

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: bgColor }}
    >
      {/* Subtle tile-like map background — looks like a real map base layer */}
      <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 0 }} aria-hidden="true">
        <defs>
          {/* Fine grid = city block texture */}
          <pattern id="block-grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <rect width="60" height="60" fill="none" stroke={theme === 'light' ? '#DBEAFE' : '#1e3a5f'} strokeWidth="0.4" />
          </pattern>
          {/* Slightly larger grid = districts */}
          <pattern id="district-grid" width="180" height="180" patternUnits="userSpaceOnUse">
            <rect width="180" height="180" fill="none" stroke={theme === 'light' ? '#BFDBFE' : '#1d4ed8'} strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#block-grid)" />
        <rect width="100%" height="100%" fill="url(#district-grid)" />
      </svg>

      {/* Main SVG map */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 1 }}
      >
        <defs>
          {/* Glow filter — light use only */}
          <filter id="cp-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="cp-strong-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          {/* Drop shadow for cards */}
          <filter id="label-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#00000020" />
          </filter>
        </defs>

        {/* ── Landmarks (Bengaluru Parks & Lakes represented in Google Maps style) ── */}
        <g opacity="0.85">
          {/* Cubbon Park */}
          <rect x="330" y="320" width="60" height="40" rx="8" fill={theme === 'light' ? '#E2F1E3' : '#143c22'} />
          <text x="360" y="343" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={theme === 'light' ? '#1b5e20' : '#81c784'} opacity="0.75" fontFamily="Inter, sans-serif">Cubbon Park</text>

          {/* Lalbagh Garden */}
          <ellipse cx="360" cy="450" rx="35" ry="20" fill={theme === 'light' ? '#E2F1E3' : '#143c22'} />
          <text x="360" y="453" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={theme === 'light' ? '#1b5e20' : '#81c784'} opacity="0.75" fontFamily="Inter, sans-serif">Lalbagh</text>

          {/* Ulsoor Lake */}
          <path d="M 440,320 Q 460,310 470,335 T 450,350 Z" fill={theme === 'light' ? '#D0E7FC' : '#1a365d'} stroke={theme === 'light' ? '#BFDBFE' : '#1d4ed8'} strokeWidth="0.5" />
          <text x="453" y="333" textAnchor="middle" fontSize="6" fontWeight="700" fill={theme === 'light' ? '#1d4ed8' : '#93c5fd'} opacity="0.8" fontFamily="Inter, sans-serif">Ulsoor Lake</text>

          {/* Hebbal Lake */}
          <ellipse cx="380" cy="180" rx="25" ry="14" fill={theme === 'light' ? '#D0E7FC' : '#1a365d'} stroke={theme === 'light' ? '#BFDBFE' : '#1d4ed8'} strokeWidth="0.5" />
          <text x="380" y="183" textAnchor="middle" fontSize="6" fontWeight="700" fill={theme === 'light' ? '#1d4ed8' : '#93c5fd'} opacity="0.8" fontFamily="Inter, sans-serif">Hebbal Lake</text>
        </g>

        {/* ── Corridor base paths (thick, light gray road bed) ─────── */}
        {CORRIDORS.map((c, i) => {
          const isSecondary = SECONDARY_ROADS.includes(c.name);
          const baseWidth = isSecondary ? (hoveredCorr === c.name ? 6 : 4.5) : (hoveredCorr === c.name ? 9 : 7);
          return (
            <path
              key={`base-${i}`}
              d={c.path}
              fill="none"
              stroke={roadBase}
              strokeWidth={baseWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {/* ── Traffic color overlay (thin, vivid, consumer-grade) ───── */}
        {CORRIDORS.map((c, i) => {
          const st = corridorStatus(c);
          const col = corridorStroke(c);
          const isClosed = st === 'CLOSED';
          const isSecondary = SECONDARY_ROADS.includes(c.name);
          const overlayWidth = isSecondary ? (hoveredCorr === c.name ? 2.5 : 1.5) : (hoveredCorr === c.name ? 4 : 2.5);
          return (
            <g
              key={`traffic-${i}`}
              onMouseEnter={(e) => {
                setHoveredCorr(c.name);
                const rect = (e.currentTarget as SVGGElement).ownerSVGElement!.getBoundingClientRect();
                setTooltip({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top - 40,
                  text: `${c.name} · ${trafficLabel(c.stress, isClosed)}`
                });
              }}
              onMouseLeave={() => { setHoveredCorr(null); setTooltip(null); }}
            >
              <path
                d={c.path}
                fill="none"
                stroke={col}
                strokeWidth={overlayWidth}
                strokeOpacity={0.85}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={isClosed ? '8 5' : undefined}
              />
              {/* Animated flow dots for open roads */}
              {!isClosed && (
                <path
                  d={c.path}
                  fill="none"
                  stroke={col}
                  strokeWidth={isSecondary ? 0.8 : 1.5}
                  strokeOpacity={0.7}
                  strokeLinecap="round"
                  strokeDasharray="6 28"
                  style={{
                    animation: `dash-flow ${3 + i * 0.25}s linear infinite`,
                    animationDelay: `${i * 0.15}s`
                  }}
                />
              )}
            </g>
          );
        })}

        {/* ── Role-specific route highlight ─────────────────────────── */}
        {role === 'citizen' && (
          <path
            d="M 340,490 C 390,480 410,420 400,370"
            fill="none"
            stroke="#2563EB"
            strokeWidth="4"
            strokeOpacity="0.5"
            strokeLinecap="round"
            strokeDasharray="8 4"
            filter="url(#cp-glow)"
          />
        )}
        {role === 'emergency' && (
          <path
            d="M 400,370 L 385,240 L 375,150"
            fill="none"
            stroke="#EF4444"
            strokeWidth="5"
            strokeOpacity="0.6"
            strokeLinecap="round"
            filter="url(#cp-glow)"
          />
        )}
        {role === 'flipkart' && (
          <path
            d="M 470,250 C 500,340 520,400 500,470 C 520,530 555,590 555,620"
            fill="none"
            stroke="#7C3AED"
            strokeWidth="4"
            strokeOpacity="0.5"
            strokeLinecap="round"
            strokeDasharray="10 5"
            filter="url(#cp-glow)"
          />
        )}

        {/* ── Hotspot incident dots (clean, small, no big pulsing rings) */}
        {hotspots.map((h, i) => {
          const x = lonToX(h.centroid_lon);
          const y = latToY(h.centroid_lat);
          const intensity = Math.min(h.density_score / 12, 1);
          const col = intensity > 0.7 ? '#EF4444' : intensity > 0.4 ? '#F59E0B' : '#22C55E';
          if (x < 10 || x > W - 10 || y < 10 || y > H - 10) return null;
          return (
            <g key={`hs-${i}`}>
              {/* Small pulse ring — subtle */}
              <circle cx={x} cy={y} r="3" fill="none" stroke={col} strokeWidth="1" strokeOpacity="0.5">
                <animate attributeName="r" values="3;10;3" dur={`${2.5 + (i % 4) * 0.5}s`} repeatCount="indefinite" />
                <animate attributeName="stroke-opacity" values="0.5;0;0.5" dur={`${2.5 + (i % 4) * 0.5}s`} repeatCount="indefinite" />
              </circle>
              {/* Core dot */}
              <circle cx={x} cy={y} r="3" fill={col} fillOpacity="0.9" />
            </g>
          );
        })}

        {/* ── Selected event highlight ────────────────────────────────── */}
        {selectedEventId && (
          <circle
            cx="400" cy="320" r="16"
            fill={accentColor}
            fillOpacity="0.15"
            stroke={accentColor}
            strokeWidth="2"
            filter="url(#cp-strong-glow)"
          >
            <animate attributeName="r" values="12;20;12" dur="1.6s" repeatCount="indefinite" />
          </circle>
        )}

        {/* ── Zone labels — Google Maps style pill labels ───────────── */}
        {ZONES.map((z) => {
          const x = lonToX(z.lon);
          const y = latToY(z.lat);
          if (x < 30 || x > W - 30 || y < 20 || y > H - 20) return null;
          const labelW = z.name.length * 6 + 20;

          return (
            <g
              key={z.name}
              style={{ cursor: 'pointer' }}
              onClick={() => onZoneClick(z.name)}
            >
              {/* Zone dot */}
              <circle cx={x} cy={y} r="5" fill={accentColor} fillOpacity="0.9" filter="url(#cp-glow)" />
              <circle cx={x} cy={y} r="10" fill={accentColor} fillOpacity="0.1" stroke={accentColor} strokeWidth="0.8" strokeOpacity="0.4" />

              {/* Clean pill label — white background, no raw monospace */}
              <g filter="url(#label-shadow)">
                <rect
                  x={x - labelW / 2}
                  y={y + 13}
                  width={labelW}
                  height={16}
                  rx="8"
                  fill={labelBg}
                  stroke={accentColor}
                  strokeWidth="0.5"
                  strokeOpacity="0.3"
                />
                <text
                  x={x}
                  y={y + 24}
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="600"
                  fill={labelText}
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {z.name}
                </text>
              </g>
            </g>
          );
        })}

        {/* ── Custom markers overlay ─────────────────────────────────── */}
        {markers && markers.map((m, idx) => {
          const x = lonToX(m.lon);
          const y = latToY(m.lat);
          if (x < 10 || x > W - 10 || y < 10 || y > H - 10) return null;

          const labelUpper = m.label.toUpperCase();
          let type: 'hospital' | 'police' | 'delivery' | 'incident' | 'default' = 'default';
          if (labelUpper.includes('HOSPITAL') || labelUpper.includes('HOSP') || labelUpper.includes('MANIPAL') || labelUpper.includes('FORTIS') || labelUpper.includes('ST. JOHN')) {
            type = 'hospital';
          } else if (labelUpper.includes('POLICE') || labelUpper.includes('SHIELD') || labelUpper.includes('STATION')) {
            type = 'police';
          } else if (labelUpper.includes('VAN') || labelUpper.includes('FK') || labelUpper.includes('DELIVERY') || labelUpper.includes('WAREHOUSE') || labelUpper.includes('HUB') || labelUpper.includes('AMB')) {
            type = 'delivery';
          } else if (labelUpper.includes('INCIDENT') || labelUpper.includes('ALERT')) {
            type = 'incident';
          }

          const colors: Record<string, string> = {
            hospital: '#DC2626',
            police: '#2563EB',
            delivery: '#7C3AED',
            incident: '#EA580C',
            default: m.color || '#2563EB',
          };
          const color = colors[type];

          // Clean label (first word only, human readable)
          const cleanLabel = m.label.split('(')[0].trim();

          return (
            <g key={idx} style={{ cursor: 'pointer' }} filter="url(#label-shadow)">
              {/* Background halo */}
              <circle cx={x} cy={y} r="14" fill={color} fillOpacity="0.08" stroke={color} strokeWidth="0.8" strokeOpacity="0.2" />

              {/* Icon circle */}
              {type === 'hospital' && (
                <g>
                  <circle cx={x} cy={y} r="8" fill="#DC2626" />
                  <rect x={x - 1.5} y={y - 4.5} width="3" height="9" fill="#fff" rx="0.5" />
                  <rect x={x - 4.5} y={y - 1.5} width="9" height="3" fill="#fff" rx="0.5" />
                </g>
              )}
              {type === 'police' && (
                <g>
                  <circle cx={x} cy={y} r="8" fill="#2563EB" />
                  <path d={`M ${x} ${y-4} L ${x+3} ${y-2.5} L ${x+3} ${y+1} C ${x+3} ${y+4} ${x} ${y+5} ${x} ${y+5} C ${x} ${y+5} ${x-3} ${y+4} ${x-3} ${y+1} L ${x-3} ${y-2.5} Z`} fill="#fff" />
                </g>
              )}
              {(type === 'delivery' || type === 'default') && (
                <g>
                  <circle cx={x} cy={y} r="8" fill={color} />
                  <circle cx={x} cy={y} r="3" fill="#fff" />
                </g>
              )}
              {type === 'incident' && (
                <g>
                  <circle cx={x} cy={y} r="8" fill="#EA580C" />
                  <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff" fontFamily="Inter, sans-serif">!</text>
                </g>
              )}

              {/* Clean readable label */}
              <rect
                x={x - cleanLabel.length * 3.2}
                y={y - 22}
                width={cleanLabel.length * 6.4}
                height={13}
                rx="6"
                fill={labelBg}
                stroke={color}
                strokeWidth="0.5"
                strokeOpacity="0.4"
              />
              <text
                x={x}
                y={y - 12}
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="600"
                fill={color}
                fontFamily="Inter, system-ui, sans-serif"
              >
                {cleanLabel}
              </text>
            </g>
          );
        })}
      </svg>

      {/* ── Tooltip ─────────────────────────────────────────────────── */}
      {tooltip && (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x,
            top: tooltip.y,
            background: 'rgba(15,23,42,0.88)',
            color: '#f1f5f9',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 600,
            fontFamily: 'Inter, sans-serif',
            pointerEvents: 'none',
            zIndex: 30,
            whiteSpace: 'nowrap',
          }}
        >
          {tooltip.text}
        </div>
      )}

      {/* ── Traffic Legend (bottom-left) ─────────────────────────────── */}
      <div
        className="absolute bottom-4 left-4 z-10"
        style={{
          background: 'rgba(255,255,255,0.92)',
          border: '1px solid rgba(226,232,240,0.8)',
          borderRadius: '12px',
          padding: '10px 14px',
          fontSize: '10px',
          color: '#475569',
          fontFamily: 'Inter, system-ui, sans-serif',
          backdropFilter: 'blur(8px)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        }}
      >
        <p style={{ fontWeight: 700, color: '#64748B', marginBottom: '6px', letterSpacing: '0.05em', textTransform: 'uppercase', fontSize: '9px' }}>
          Traffic
        </p>
        {[
          { col: '#22C55E', label: 'Clear' },
          { col: '#F59E0B', label: 'Moderate' },
          { col: '#EF4444', label: 'Heavy / Closed' },
        ].map(({ col, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ width: '20px', height: '3px', borderRadius: '2px', background: col, display: 'inline-block' }} />
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* ── Live indicator (top-right) ────────────────────────────────── */}
      <div
        className="absolute top-3 right-3 z-10 flex items-center gap-2"
        style={{
          background: 'rgba(255,255,255,0.92)',
          border: '1px solid rgba(226,232,240,0.7)',
          borderRadius: '20px',
          padding: '5px 10px',
          fontSize: '10px',
          color: '#64748B',
          fontFamily: 'Inter, system-ui, sans-serif',
          backdropFilter: 'blur(8px)',
          boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
          fontWeight: 600,
        }}
      >
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22C55E', display: 'inline-block', animation: 'pulse 2s ease-in-out infinite' }} />
        Live · Bengaluru
      </div>

      {/* CSS for flow animation */}
      <style>{`
        @keyframes dash-flow {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: -100; }
        }
      `}</style>
    </div>
  );
}
