import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Shield, User, Truck, Flame, AlertTriangle, Activity,
  TrendingUp, MapPin, Clock, Zap, BarChart2,
  ChevronRight, Filter, Radio, Cpu, Navigation,
  AlertCircle, CheckCircle2, XCircle, Info,
  CloudRain, Construction, Train, CalendarRange,
  RefreshCw, Eye, Terminal
} from 'lucide-react';
import CityMap from '@/components/CityMap';
import NavRail from '@/components/NavRail';
import rawEvents from '@/data/generatedEvents.json';
import cityData from '@/data/cityIntelligence.json';

// ─── Types ────────────────────────────────────────────────────────────
export type RoleType = 'police' | 'citizen' | 'flipkart' | 'emergency';

interface Event {
  event_id: string;
  event_type: string;
  event_cause: string;
  zone: string;
  corridor: string;
  police_station: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  status: string;
  risk_score: number;
  severity: string;
  requires_road_closure: boolean;
  confidence: number;
  priority: string;
  time_of_day: string;
  risk_breakdown?: {
    factors: { severity: number; duration: number; zone: number; recurrence: number; road_closure: number };
  };
  explanation?: string[];
  classification_reasons?: string[];
}

type SimKey = 'road_closure' | 'heavy_rain' | 'event_spike' | 'metro_delay';

interface RoleConfig {
  label: string;
  tagline: string;
  icon: React.ElementType;
  color: string;
  accentHex: string;
  kpis: { label: string; icon: React.ElementType; getValue: (events: Event[]) => string; delta?: string }[];
  filterFn?: (e: Event) => boolean;
  aiTitle: string;
  aiDescription: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────
const eventList = (rawEvents as Event[]).slice(0, 500);

function timeAgo(ts: string): string {
  const diff = (Date.now() - new Date(ts).getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function riskColor(score: number): string {
  if (score >= 0.7) return '#ef4444';
  if (score >= 0.45) return '#f59e0b';
  return '#10b981';
}
function riskLabel(score: number): string {
  if (score >= 0.7) return 'HIGH';
  if (score >= 0.45) return 'MEDIUM';
  return 'LOW';
}
function eventTypeColor(type: string): string {
  const map: Record<string, string> = {
    ACCIDENT: '#ef4444',
    ROAD_BLOCK: '#f97316',
    BREAKDOWN: '#f59e0b',
    UNKNOWN: '#6b7280',
  };
  return map[type] || '#6b7280';
}

// ─── Role Configuration ───────────────────────────────────────────────
const ROLES: Record<RoleType, RoleConfig> = {
  police: {
    label: 'Traffic Police Command',
    tagline: 'Urban Enforcement & Real-Time Traffic Control',
    icon: Shield,
    color: 'police',
    accentHex: '#3b82f6',
    kpis: [
      {
        label: 'Active Incidents',
        icon: AlertTriangle,
        getValue: (evs) => evs.filter(e => e.status === 'active').length.toString(),
        delta: '+3 in last hour',
      },
      {
        label: 'Avg Risk Score',
        icon: TrendingUp,
        getValue: (evs) => (evs.reduce((s, e) => s + e.risk_score, 0) / evs.length).toFixed(3),
        delta: 'System-wide',
      },
      {
        label: 'Road Closures',
        icon: Construction,
        getValue: (evs) => evs.filter(e => e.requires_road_closure).length.toString(),
        delta: 'Require rerouting',
      },
      {
        label: 'High Priority',
        icon: Zap,
        getValue: (evs) => evs.filter(e => e.priority === 'high').length.toString(),
        delta: 'Immediate dispatch',
      },
    ],
    aiTitle: 'Police Command Intelligence',
    aiDescription: 'High-risk intersections and deployment priority zones based on real-time incident clustering.',
  },
  citizen: {
    label: 'Citizen Safety Portal',
    tagline: 'Public Transit Alerts & Safe Route Guidance',
    icon: User,
    color: 'citizen',
    accentHex: '#10b981',
    kpis: [
      {
        label: 'Safe Zones',
        icon: CheckCircle2,
        getValue: () => cityData.riskZones.filter(z => z.risk_level === 'LOW').length.toString(),
        delta: 'Low-risk areas',
      },
      {
        label: 'Open Roads',
        icon: Navigation,
        getValue: (evs) => (evs.filter(e => !e.requires_road_closure).length).toString(),
        delta: 'Unobstructed',
      },
      {
        label: 'Active Alerts',
        icon: AlertCircle,
        getValue: (evs) => evs.filter(e => e.severity === 'HIGH').length.toString(),
        delta: 'In your area',
      },
      {
        label: 'City Risk Index',
        icon: BarChart2,
        getValue: () => (cityData.summary.average_global_risk_score * 100).toFixed(1) + '%',
        delta: 'City average',
      },
    ],
    filterFn: (e) => e.severity !== 'LOW',
    aiTitle: 'Citizen Safety Advisory',
    aiDescription: 'Current safe corridors and areas to avoid based on AI incident clustering.',
  },
  flipkart: {
    label: 'Flipkart Logistics Control',
    tagline: 'Real-Time Delivery Route Optimization Engine',
    icon: Truck,
    color: 'flipkart',
    accentHex: '#06b6d4',
    kpis: [
      {
        label: 'Blocked Corridors',
        icon: XCircle,
        getValue: () => cityData.blockedCorridors.length.toString(),
        delta: 'Route rerouting needed',
      },
      {
        label: 'ETA Impact',
        icon: Clock,
        getValue: (evs) => `+${Math.round(evs.filter(e => e.requires_road_closure).length * 3.2)}m`,
        delta: 'Average delay added',
      },
      {
        label: 'Breakdown Events',
        icon: AlertTriangle,
        getValue: (evs) => evs.filter(e => e.event_type === 'BREAKDOWN').length.toString(),
        delta: 'Fleet risk zones',
      },
      {
        label: 'Safe Corridors',
        icon: CheckCircle2,
        getValue: () => Math.max(0, 20 - cityData.blockedCorridors.length).toString(),
        delta: 'Available routes',
      },
    ],
    filterFn: (e) => e.event_type === 'BREAKDOWN' || e.requires_road_closure,
    aiTitle: 'Logistics Route Intelligence',
    aiDescription: 'Optimized delivery corridors and predicted delay windows for active fleet management.',
  },
  emergency: {
    label: 'Emergency Response Console',
    tagline: 'Critical Incident Command & Ambulance Dispatch',
    icon: Flame,
    color: 'emergency',
    accentHex: '#ef4444',
    kpis: [
      {
        label: 'Critical Events',
        icon: Flame,
        getValue: (evs) => evs.filter(e => e.risk_score >= 0.7).length.toString(),
        delta: 'Immediate response',
      },
      {
        label: 'Accidents',
        icon: AlertTriangle,
        getValue: (evs) => evs.filter(e => e.event_type === 'ACCIDENT').length.toString(),
        delta: 'Confirmed incidents',
      },
      {
        label: 'Road Blocks',
        icon: Construction,
        getValue: (evs) => evs.filter(e => e.event_type === 'ROAD_BLOCK').length.toString(),
        delta: 'Access blocked',
      },
      {
        label: 'Response Zones',
        icon: Radio,
        getValue: () => cityData.hotspotZones.length.toString(),
        delta: 'Active hotspots',
      },
    ],
    filterFn: (e) => e.severity === 'HIGH' || e.event_type === 'ACCIDENT',
    aiTitle: 'Emergency Dispatch Intelligence',
    aiDescription: 'Priority-sorted incident queue with ambulance routing and corridor clearance recommendations.',
  },
};

// ─── Simulation Scenarios ─────────────────────────────────────────────
const SIMULATIONS: { key: SimKey; label: string; icon: React.ElementType; desc: string }[] = [
  { key: 'road_closure', label: 'Road Closure', icon: Construction, desc: 'Block top stress corridors, reroute traffic.' },
  { key: 'heavy_rain',   label: 'Heavy Rain',   icon: CloudRain,    desc: 'Add 20% congestion delay to all routes.' },
  { key: 'event_spike',  label: 'Event Spike',  icon: CalendarRange, desc: 'Simulate mass gathering at Central zone.' },
  { key: 'metro_delay',  label: 'Metro Delay',  icon: Train,        desc: 'Metro halt shifts demand to road network.' },
];

// ─── Main Component ───────────────────────────────────────────────────
interface ControlRoomProps {
  role: RoleType;
}

export default function ControlRoom({ role }: ControlRoomProps) {
  const roleConfig = ROLES[role];
  const RoleIcon = roleConfig.icon;

  const baseEvents = roleConfig.filterFn
    ? eventList.filter(roleConfig.filterFn)
    : eventList;

  const [displayedEvents, setDisplayedEvents] = useState<Event[]>(baseEvents.slice(0, 30));
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [activeSimulations, setActiveSimulations] = useState<SimKey[]>([]);
  const [activeZoneFilter, setActiveZoneFilter] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [liveCount, setLiveCount] = useState(0);
  const [simulationResults, setSimulationResults] = useState<Record<string, string>>({});
  const feedRef = useRef<HTMLDivElement>(null);
  const tickRef = useRef(0);

  // ── Live feed simulation: ingest a new event every 5s ──────────────
  useEffect(() => {
    const interval = setInterval(() => {
      tickRef.current += 1;
      const idx = (tickRef.current * 7 + 31) % baseEvents.length;
      const newEvent = { ...baseEvents[idx], event_id: `LIVE-${Date.now()}`, status: 'active' };
      setDisplayedEvents(prev => [newEvent, ...prev.slice(0, 49)]);
      setLiveCount(c => c + 1);
      if (feedRef.current) feedRef.current.scrollTop = 0;
    }, 5000);
    return () => clearInterval(interval);
  }, [baseEvents]);

  // ── When role changes, reset state ─────────────────────────────────
  useEffect(() => {
    setDisplayedEvents(baseEvents.slice(0, 30));
    setSelectedEvent(null);
    setActiveZoneFilter(null);
    setSeverityFilter('ALL');
    setLiveCount(0);
  }, [role]);

  // ── Zone filter from map click ──────────────────────────────────────
  const handleZoneClick = useCallback((zoneName: string) => {
    setActiveZoneFilter(prev => prev === zoneName ? null : zoneName);
  }, []);

  // ── Toggle simulation scenario ──────────────────────────────────────
  const toggleSimulation = (key: SimKey) => {
    setActiveSimulations(prev => {
      const next = prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key];
      // Calculate simulation impact
      const results: Record<string, string> = {};
      if (next.includes('road_closure')) {
        results['avg_delay'] = '+18 min';
        results['rerouted'] = '23 routes affected';
        results['risk_delta'] = '+12% global risk';
      }
      if (next.includes('heavy_rain')) {
        results['visibility'] = 'Reduced 40%';
        results['accident_prob'] = '+28% accident probability';
        results['speed_limit'] = 'Advised: 30 km/h';
      }
      if (next.includes('event_spike')) {
        results['crowd_density'] = 'HIGH at Central Zone';
        results['parking_load'] = '95% saturation';
        results['response_time'] = '+8 min avg response';
      }
      if (next.includes('metro_delay')) {
        results['road_demand'] = '+35% road traffic';
        results['peak_zones'] = 'Indiranagar, Hebbal critical';
        results['alt_routes'] = '6 alternate routes suggested';
      }
      setSimulationResults(results);
      return next;
    });
  };

  // ── Filtered feed ───────────────────────────────────────────────────
  const filteredEvents = displayedEvents.filter(e => {
    const sevMatch = severityFilter === 'ALL' || e.severity === severityFilter;
    const zoneMatch = !activeZoneFilter || e.zone === activeZoneFilter || e.corridor.includes(activeZoneFilter);
    return sevMatch && zoneMatch;
  });

  // ── Compute KPI values ──────────────────────────────────────────────
  const kpiValues = roleConfig.kpis.map(k => ({
    ...k,
    value: k.getValue(displayedEvents),
  }));

  // ── Apply sim modifier to global risk ──────────────────────────────
  const baseRisk = cityData.summary.average_global_risk_score;
  const simRiskDelta = activeSimulations.length * 0.06;
  const currentRisk = Math.min(1, baseRisk + simRiskDelta);

  return (
    <div className="flex h-screen overflow-hidden" data-role={role}>
      <NavRail />
      <div className="control-room-shell flex-1">

      {/* ═══════════════════════════════════════════════════════════
          TOP BAR — KPI Counters + Status
      ══════════════════════════════════════════════════════════════ */}
      <div className="cr-topbar glass-panel border-b border-white/5 flex items-stretch gap-0 overflow-hidden">
        {/* Role identity */}
        <div className="flex items-center gap-3 px-5 border-r border-white/5 min-w-[260px]">
          <div
            className="p-2.5 rounded-xl flex-shrink-0"
            style={{ background: roleConfig.accentHex + '18', border: `1px solid ${roleConfig.accentHex}40` }}
          >
            <RoleIcon className="w-5 h-5" style={{ color: roleConfig.accentHex }} />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] uppercase" style={{ color: roleConfig.accentHex }}>
              {role.toUpperCase()} MODE
            </p>
            <p className="text-sm font-semibold text-white leading-tight">{roleConfig.label}</p>
          </div>
        </div>

        {/* KPI tiles */}
        {kpiValues.map((kpi, i) => {
          const KpiIcon = kpi.icon;
          return (
            <div
              key={i}
              className="flex-1 flex items-center gap-3 px-5 border-r border-white/5 hover:bg-white/[0.02] transition-colors"
            >
              <div
                className="p-2 rounded-lg flex-shrink-0"
                style={{ background: roleConfig.accentHex + '14' }}
              >
                <KpiIcon className="w-4 h-4" style={{ color: roleConfig.accentHex }} />
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">{kpi.label}</p>
                <p className="kpi-value">{kpi.value}</p>
                {kpi.delta && (
                  <p className="text-[10px] text-gray-600 mt-0.5">{kpi.delta}</p>
                )}
              </div>
            </div>
          );
        })}

        {/* Global risk meter */}
        <div className="flex items-center gap-4 px-5 min-w-[200px]">
          <div className="relative flex-shrink-0">
            <svg width="56" height="56">
              <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
              <circle
                cx="28" cy="28" r="22"
                fill="none"
                stroke={riskColor(currentRisk)}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${currentRisk * 138} 138`}
                transform="rotate(-90 28 28)"
                style={{ transition: 'stroke-dasharray 0.8s ease' }}
              />
            </svg>
            <span
              className="absolute inset-0 flex items-center justify-center text-[10px] font-bold mono"
              style={{ color: riskColor(currentRisk) }}
            >
              {(currentRisk * 100).toFixed(0)}
            </span>
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">City Risk</p>
            <p
              className="text-sm font-bold mono"
              style={{ color: riskColor(currentRisk) }}
            >
              {riskLabel(currentRisk)}
            </p>
            {activeSimulations.length > 0 && (
              <p className="text-[10px] text-amber-400 mt-0.5 animate-pulse">
                ⚡ {activeSimulations.length} sim active
              </p>
            )}
          </div>
        </div>

        {/* Live indicator */}
        <div className="flex items-center gap-2 px-4 border-l border-white/5">
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              <span className="status-dot live animate-blink-dot" />
              <span className="text-[10px] font-semibold text-emerald-400 mono">LIVE</span>
            </div>
            <span className="text-[9px] text-gray-600 mono">{liveCount} new events</span>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          LEFT PANEL — Incident Feed
      ══════════════════════════════════════════════════════════════ */}
      <div className="cr-incidents glass-panel border-r border-white/5 flex flex-col overflow-hidden">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5" style={{ color: roleConfig.accentHex }} />
            <span className="text-xs font-semibold text-white">Incident Feed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] mono text-gray-500">{filteredEvents.length} events</span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 px-3 py-2.5 border-b border-white/5 flex-shrink-0 flex-wrap">
          {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(sev => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`text-[9px] font-semibold px-2 py-1 rounded-md uppercase tracking-wider transition-all ${
                severityFilter === sev
                  ? 'text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
              style={severityFilter === sev ? {
                background: sev === 'HIGH' ? '#ef444420' : sev === 'MEDIUM' ? '#f59e0b20' : sev === 'LOW' ? '#10b98120' : roleConfig.accentHex + '20',
                border: `1px solid ${sev === 'HIGH' ? '#ef4444' : sev === 'MEDIUM' ? '#f59e0b' : sev === 'LOW' ? '#10b981' : roleConfig.accentHex}40`,
              } : { border: '1px solid transparent' }}
            >
              {sev}
            </button>
          ))}
          {activeZoneFilter && (
            <button
              onClick={() => setActiveZoneFilter(null)}
              className="text-[9px] px-2 py-1 rounded-md flex items-center gap-1"
              style={{ background: '#8b5cf620', border: '1px solid #8b5cf640', color: '#a78bfa' }}
            >
              <MapPin className="w-2.5 h-2.5" />
              {activeZoneFilter}
              <span>×</span>
            </button>
          )}
        </div>

        {/* Scrollable Feed */}
        <div ref={feedRef} className="flex-1 panel-scroll px-2 py-2 space-y-1">
          {filteredEvents.map((event, i) => (
            <div
              key={event.event_id + i}
              onClick={() => setSelectedEvent(prev => prev?.event_id === event.event_id ? null : event)}
              className={`incident-card severity-${event.severity} animate-fade-in ${
                selectedEvent?.event_id === event.event_id ? 'selected' : ''
              }`}
              style={{ animationDelay: `${i * 0.02}s` }}
            >
              {/* Type badge + time */}
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
                    style={{
                      background: eventTypeColor(event.event_type) + '20',
                      color: eventTypeColor(event.event_type),
                      border: `1px solid ${eventTypeColor(event.event_type)}30`
                    }}
                  >
                    {event.event_type.replace('_', ' ')}
                  </span>
                  {event.requires_road_closure && (
                    <span className="text-[8px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1.5 py-0.5 rounded">
                      CLOSURE
                    </span>
                  )}
                </div>
                <span className="text-[9px] text-gray-600 mono">{timeAgo(event.timestamp)}</span>
              </div>

              {/* Location */}
              <div className="flex items-center gap-1 mb-1.5">
                <MapPin className="w-2.5 h-2.5 text-gray-500 flex-shrink-0" />
                <span className="text-[10px] text-gray-300 truncate">
                  {event.corridor !== 'NULL' ? event.corridor : event.zone !== 'NULL' ? event.zone : event.police_station}
                </span>
              </div>

              {/* Risk bar */}
              <div className="flex items-center gap-2">
                <div className="risk-bar-track flex-1">
                  <div
                    className="risk-bar-fill"
                    style={{
                      width: `${event.risk_score * 100}%`,
                      background: `linear-gradient(90deg, ${riskColor(event.risk_score)}, ${riskColor(event.risk_score)}aa)`,
                    }}
                  />
                </div>
                <span
                  className="text-[9px] font-bold mono flex-shrink-0"
                  style={{ color: riskColor(event.risk_score) }}
                >
                  {(event.risk_score * 100).toFixed(0)}%
                </span>
              </div>

              {/* Confidence */}
              <div className="flex items-center justify-between mt-1">
                <span className="text-[8px] text-gray-600">Conf: {((event.confidence || 0.88) * 100).toFixed(0)}%</span>
                <span className="text-[8px] mono text-gray-600">{event.time_of_day?.replace('_', ' ')}</span>
              </div>
            </div>
          ))}

          {filteredEvents.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <Filter className="w-8 h-8 text-gray-700 mb-2" />
              <p className="text-xs text-gray-600">No events match filters</p>
            </div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          CENTER PANEL — City Map
      ══════════════════════════════════════════════════════════════ */}
      <div className="cr-map relative overflow-hidden">
        {/* Map header overlay */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-3"
             style={{ background: 'linear-gradient(to bottom, rgba(3,6,14,0.85) 0%, transparent 100%)' }}>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5" style={{ color: roleConfig.accentHex }} />
            <span className="text-[11px] font-bold tracking-wider text-white">BENGALURU URBAN GRID</span>
            {activeZoneFilter && (
              <span
                className="text-[9px] px-2 py-0.5 rounded-full mono"
                style={{ background: roleConfig.accentHex + '25', color: roleConfig.accentHex }}
              >
                ZONE: {activeZoneFilter.toUpperCase()}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {activeSimulations.map(s => {
              const sim = SIMULATIONS.find(x => x.key === s)!;
              const Icon = sim.icon;
              return (
                <span
                  key={s}
                  className="flex items-center gap-1 text-[9px] px-2 py-1 rounded-full font-semibold animate-pulse"
                  style={{ background: '#f59e0b20', color: '#fbbf24', border: '1px solid #f59e0b30' }}
                >
                  <Icon className="w-2.5 h-2.5" />
                  {sim.label.toUpperCase()}
                </span>
              );
            })}
          </div>
        </div>

        <CityMap
          selectedEventId={selectedEvent?.event_id || null}
          onZoneClick={handleZoneClick}
          activeSimulations={activeSimulations}
          role={role}
        />

        {/* Hotspot zone quick stats */}
        <div
          className="absolute bottom-4 right-4 z-10 glass-card rounded-xl p-3 text-[10px] space-y-1.5 min-w-[160px]"
        >
          <p className="font-semibold text-gray-400 uppercase tracking-wider mb-2">Top Hotspots</p>
          {cityData.hotspotZones.slice(0, 5).map((hz, i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <span className="text-gray-500 truncate">{hz.zone_name === 'NULL' ? `Zone ${i+1}` : hz.zone_name}</span>
              <span
                className="mono font-bold flex-shrink-0"
                style={{ color: riskColor(hz.density_score / 12) }}
              >
                {hz.incident_count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          RIGHT PANEL — AI Decision + Simulation Engine
      ══════════════════════════════════════════════════════════════ */}
      <div className="cr-ai glass-panel border-l border-white/5 flex flex-col overflow-hidden">

        {/* AI Panel Header */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 flex-shrink-0">
          <Cpu className="w-3.5 h-3.5" style={{ color: roleConfig.accentHex }} />
          <span className="text-xs font-semibold text-white">AI Decision Engine</span>
          <span
            className="ml-auto text-[9px] px-1.5 py-0.5 rounded font-bold uppercase mono"
            style={{ background: roleConfig.accentHex + '20', color: roleConfig.accentHex }}
          >
            Phase 3 Active
          </span>
        </div>

        <div className="flex-1 panel-scroll px-3 py-3 space-y-4">

          {/* ── Selected Event Detail ──────────────────────── */}
          {selectedEvent ? (
            <div
              className="rounded-xl p-3 space-y-3 animate-fade-in"
              style={{ background: roleConfig.accentHex + '0c', border: `1px solid ${roleConfig.accentHex}25` }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-white">{selectedEvent.event_type.replace('_', ' ')}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {selectedEvent.corridor !== 'NULL' ? selectedEvent.corridor : selectedEvent.police_station}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="text-gray-600 hover:text-gray-400 transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Risk factors breakdown */}
              <div className="space-y-2">
                <p className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold">Risk Factor Breakdown</p>
                {selectedEvent.risk_breakdown && Object.entries(selectedEvent.risk_breakdown.factors).map(([factor, val]) => (
                  <div key={factor}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[9px] text-gray-400 capitalize">{factor.replace('_', ' ')}</span>
                      <span
                        className="text-[9px] mono font-bold"
                        style={{ color: riskColor(val / 0.25) }}
                      >
                        {(val * 100).toFixed(0)}
                      </span>
                    </div>
                    <div className="risk-bar-track">
                      <div
                        className="risk-bar-fill"
                        style={{
                          width: `${Math.min(val * 400, 100)}%`,
                          background: riskColor(val / 0.25),
                          transition: 'width 0.7s cubic-bezier(0.34,1.56,0.64,1)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* AI Explanation */}
              {selectedEvent.explanation && selectedEvent.explanation.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold flex items-center gap-1">
                    <Terminal className="w-2.5 h-2.5" />
                    AI Reasoning
                  </p>
                  {selectedEvent.explanation.map((exp, i) => (
                    <div key={i} className="flex gap-2">
                      <ChevronRight className="w-2.5 h-2.5 text-gray-600 mt-0.5 flex-shrink-0" />
                      <p className="text-[9px] text-gray-400 leading-relaxed">{exp}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Classification reason */}
              {selectedEvent.classification_reasons?.[0] && (
                <div
                  className="rounded-lg p-2 flex gap-2"
                  style={{ background: '#3b82f608', border: '1px solid #3b82f620' }}
                >
                  <Info className="w-3 h-3 text-blue-400 flex-shrink-0 mt-0.5" />
                  <p className="text-[9px] text-blue-300 leading-relaxed">
                    {selectedEvent.classification_reasons[0]}
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* ── Default AI Overview ──────────────────────── */
            <div className="space-y-3">
              <div
                className="rounded-xl p-3"
                style={{ background: roleConfig.accentHex + '0c', border: `1px solid ${roleConfig.accentHex}20` }}
              >
                <p className="text-xs font-semibold text-white mb-1">{roleConfig.aiTitle}</p>
                <p className="text-[10px] text-gray-400 leading-relaxed">{roleConfig.aiDescription}</p>
              </div>

              {/* Top risk zones */}
              <div>
                <p className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold mb-2">Top Risk Zones</p>
                <div className="space-y-1.5">
                  {cityData.riskZones.filter(z => z.zone !== 'NULL').slice(0, 6).map((zone, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ background: zone.risk_level === 'HIGH' ? '#ef4444' : zone.risk_level === 'MEDIUM' ? '#f59e0b' : '#10b981' }}
                      />
                      <span className="text-[10px] text-gray-400 flex-1 truncate">{zone.zone}</span>
                      <span
                        className="text-[9px] mono font-bold"
                        style={{ color: zone.risk_level === 'HIGH' ? '#ef4444' : zone.risk_level === 'MEDIUM' ? '#f59e0b' : '#10b981' }}
                      >
                        {(zone.average_risk_score * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Blocked corridors */}
              <div>
                <p className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold mb-2">Stressed Corridors</p>
                <div className="space-y-1.5">
                  {cityData.blockedCorridors.slice(0, 5).map((corr, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-5 h-1 rounded-full flex-shrink-0" style={{ background: '#ef444460' }} />
                      <span className="text-[10px] text-gray-400 flex-1 truncate">{corr.corridor}</span>
                      <span className="text-[9px] mono text-rose-400">{corr.road_closures}×</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Event breakdown */}
              <div>
                <p className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold mb-2">Event Distribution</p>
                <div className="space-y-2">
                  {Object.entries(cityData.summary.event_type_breakdown).map(([type, count]) => {
                    const total = cityData.summary.total_events;
                    const pct = (count / total) * 100;
                    return (
                      <div key={type}>
                        <div className="flex justify-between text-[9px] mb-1">
                          <span className="text-gray-400">{type.replace('_', ' ')}</span>
                          <span className="mono" style={{ color: eventTypeColor(type) }}>{count.toLocaleString()}</span>
                        </div>
                        <div className="risk-bar-track">
                          <div
                            className="risk-bar-fill"
                            style={{
                              width: `${pct}%`,
                              background: eventTypeColor(type),
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <hr className="cr-divider" />

          {/* ── What-If Simulation Engine ──────────────────── */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <p className="text-xs font-semibold text-white">What-If Simulator</p>
              {activeSimulations.length > 0 && (
                <button
                  onClick={() => { setActiveSimulations([]); setSimulationResults({}); }}
                  className="ml-auto text-[9px] text-gray-500 hover:text-gray-300 flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              {SIMULATIONS.map(sim => {
                const SimIcon = sim.icon;
                const isActive = activeSimulations.includes(sim.key);
                return (
                  <button
                    key={sim.key}
                    onClick={() => toggleSimulation(sim.key)}
                    className={`sim-toggle ${isActive ? 'active' : ''}`}
                  >
                    <SimIcon className="w-3 h-3 flex-shrink-0" />
                    <span className="text-left leading-tight">{sim.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Simulation results */}
            {Object.keys(simulationResults).length > 0 && (
              <div
                className="rounded-xl p-3 space-y-2 animate-fade-in"
                style={{ background: '#f59e0b08', border: '1px solid #f59e0b25' }}
              >
                <p className="text-[9px] uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1">
                  <Eye className="w-2.5 h-2.5" />
                  Simulation Forecast
                </p>
                {Object.entries(simulationResults).map(([key, val]) => (
                  <div key={key} className="flex items-start gap-2">
                    <ChevronRight className="w-2.5 h-2.5 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-[9px] text-gray-500 capitalize">{key.replace('_', ' ')}: </span>
                      <span className="text-[9px] text-amber-300 font-semibold">{val}</span>
                    </div>
                  </div>
                ))}
                {/* Modified risk display */}
                <div className="mt-2 pt-2 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-gray-500">Projected Risk Index</span>
                    <span
                      className="text-[10px] font-bold mono"
                      style={{ color: riskColor(currentRisk) }}
                    >
                      {(currentRisk * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="risk-bar-track mt-1.5">
                    <div
                      className="risk-bar-fill"
                      style={{
                        width: `${currentRisk * 100}%`,
                        background: riskColor(currentRisk),
                      }}
                    />
                  </div>
                  <p className="text-[8px] text-amber-400 mt-1">
                    +{(simRiskDelta * 100).toFixed(0)}% from simulations
                  </p>
                </div>
              </div>
            )}

            {/* Sim tooltip */}
            {activeSimulations.length === 0 && (
              <p className="text-[9px] text-gray-600 text-center">
                Toggle scenarios above to run what-if simulations on the city map.
              </p>
            )}
          </div>

          <hr className="cr-divider" />

          {/* ── City Summary Stats ──────────────────────────── */}
          <div>
            <p className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold mb-2">Dataset Intelligence</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Total Events', value: cityData.summary.total_events.toLocaleString() },
                { label: 'High Severity', value: cityData.summary.high_severity_events.toLocaleString() },
                { label: 'Active Now', value: cityData.summary.active_vs_resolved.breakdown.active.count.toLocaleString() },
                { label: 'Resolved', value: cityData.summary.active_vs_resolved.breakdown.resolved.count.toLocaleString() },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-lg p-2.5 text-center"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
                >
                  <p className="text-[8px] text-gray-600 uppercase tracking-wider">{label}</p>
                  <p className="text-sm font-bold mono text-white mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── System Status Footer ────────────────────────── */}
          <div
            className="rounded-xl p-3 flex flex-col gap-2"
            style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}
          >
            <div className="flex items-center gap-2">
              <Activity className="w-3 h-3 text-emerald-400" />
              <span className="text-[9px] text-emerald-400 font-semibold">All Systems Operational</span>
            </div>
            {[
              { label: 'FastAPI ML Engine', ok: true },
              { label: 'Spring Boot Gateway', ok: true },
              { label: 'ASTRAM Dataset', ok: true },
              { label: 'Simulation Engine', ok: activeSimulations.length > 0 },
            ].map(({ label, ok }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-[9px] text-gray-500">{label}</span>
                <div className="flex items-center gap-1">
                  <span
                    className="status-dot"
                    style={{ background: ok ? '#10b981' : '#6b7280' }}
                  />
                  <span
                    className="text-[8px] mono"
                    style={{ color: ok ? '#10b981' : '#6b7280' }}
                  >
                    {ok ? 'ACTIVE' : 'IDLE'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </div>  {/* end control-room-shell */}
    </div>
  );
}
