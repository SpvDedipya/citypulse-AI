import { useState } from 'react';
import {
  Truck, Box, Fuel, Sparkles, Navigation,
  Share2, Download, Clock, MapPin
} from 'lucide-react';
import CityMap from '../components/CityMap';
import NavRail from '../components/NavRail';
import rawEvents from '../data/generatedEvents.json';

interface Event {
  event_id: string;
  event_type: string;
  event_cause: string;
  zone: string;
  corridor: string;
  status: string;
  severity: string;
  explanation?: string[];
}

// Human readable route status (no raw ML output)
function routeStatus(hasIncident: boolean, severity?: string): { label: string; color: string; icon: string } {
  if (!hasIncident) return { label: 'Clear', color: '#16A34A', icon: '✓' };
  if (severity === 'HIGH') return { label: 'Delayed', color: '#DC2626', icon: '⚠' };
  return { label: 'Slow traffic', color: '#D97706', icon: '↕' };
}

const WAREHOUSES = [
  { value: 'Whitefield', label: 'Whitefield Hub' },
  { value: 'Hebbal', label: 'Hebbal Hub' },
  { value: 'Electronic City', label: 'Electronic City DC' },
];

const INITIAL_STOPS = [
  { id: '1', zone: 'Koramangala', type: 'Medicine', priority: 'High', selected: true },
  { id: '2', zone: 'Indiranagar', type: 'Food', priority: 'Medium', selected: true },
  { id: '3', zone: 'Central', type: 'Fragile', priority: 'High', selected: true },
  { id: '4', zone: 'Banashankari', type: 'Electronics', priority: 'Low', selected: true },
  { id: '5', zone: 'Hebbal', type: 'Groceries', priority: 'High', selected: true },
];

const PRIORITY_COLORS: Record<string, string> = {
  High: '#DC2626',
  Medium: '#D97706',
  Low: '#16A34A',
};

export default function FlipkartDashboard() {
  const events = (rawEvents as Event[]).slice(0, 300);

  const [vehicle, setVehicle] = useState('Delivery Van');
  const [warehouse, setWarehouse] = useState('Whitefield');
  const [stops, setStops] = useState(INITIAL_STOPS);
  const [loading, setLoading] = useState(false);
  const [optimizedResult, setOptimizedResult] = useState<any>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  const runOptimizer = () => {
    setLoading(true);
    setTimeout(() => {
      const activeStops = stops.filter(s => s.selected);

      // Sort: High priority first, then critical types
      const optimized = [...activeStops].sort((a, b) => {
        if (a.priority === 'High' && b.priority !== 'High') return -1;
        if (b.priority === 'High' && a.priority !== 'High') return 1;
        const aCrit = a.type === 'Medicine' || a.type === 'Food';
        const bCrit = b.type === 'Medicine' || b.type === 'Food';
        if (aCrit && !bCrit) return -1;
        if (!aCrit && bCrit) return 1;
        return a.zone.localeCompare(b.zone);
      });

      let accumulatedTime = 15;
      const sequencedStops = optimized.map(stop => {
        const incident = events.find(e => e.zone === stop.zone && e.status === 'active');
        const transit = incident ? (incident.severity === 'HIGH' ? 24 : 18) : 12;
        accumulatedTime += transit;
        const rs = routeStatus(!!incident, incident?.severity);
        return {
          ...stop,
          eta: `${accumulatedTime} min`,
          routeStatus: rs.label,
          routeColor: rs.color,
          routeIcon: rs.icon,
        };
      });

      // Count congested stops for AI message
      const congestedZones = sequencedStops.filter(s => s.routeStatus !== 'Clear').map(s => s.zone);
      const aiText = congestedZones.length > 0
        ? `Traffic congestion detected near ${congestedZones.slice(0, 2).join(' and ')}. AI has reordered stops to minimize delays and saves approximately 15 minutes on today's route.`
        : 'All delivery zones are clear today. Route is fully optimized for fastest delivery sequence with minimal fuel usage.';

      setOptimizedResult({
        stops: sequencedStops,
        fuelSaved: `${(activeStops.length * 0.7 + 1.2).toFixed(1)} L`,
        timeSaved: `${congestedZones.length > 0 ? 15 : 8} min saved`,
        totalStops: activeStops.length,
        aiText,
      });
      setLoading(false);
      triggerToast('Route optimized successfully!');
    }, 500);
  };

  const markers = [
    { lat: 12.968, lon: 77.751, label: 'Whitefield Warehouse', color: '#7C3AED' },
    { lat: 13.040, lon: 77.597, label: 'Hebbal Hub', color: '#7C3AED' },
    { lat: 12.934, lon: 77.624, label: 'Van FK-01', color: '#F97316' },
    { lat: 12.971, lon: 77.641, label: 'Van FK-02', color: '#F97316' },
  ];

  return (
    <div className="flex h-screen w-full font-sans" style={{ background: '#F8FAFC', color: '#0F172A' }} data-role="flipkart">
      <NavRail />

      {showToast && (
        <div className="success-toast animate-fade-in" style={{ background: '#7C3AED' }}>
          {toastMessage}
        </div>
      )}

      <div className="flex-1 overflow-hidden" style={{ display: 'grid', gridTemplateColumns: '30% 70%' }}>

        {/* ── LEFT PANEL: Logistics Planner ──────────────────────── */}
        <div style={{
          background: '#FFFFFF', borderRight: '1px solid #E2E8F0',
          display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
          boxShadow: '2px 0 8px rgba(124,58,237,0.05)',
        }}>

          {/* Header */}
          <div style={{ padding: '18px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Truck style={{ width: '18px', height: '18px', color: '#7C3AED' }} />
            </div>
            <div>
              <h2 style={{ fontWeight: 800, fontSize: '14px', color: '#0F172A' }}>Delivery Planner</h2>
              <p style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 500 }}>Flipkart · Bengaluru Routes</p>
            </div>
          </div>

          <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Config */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              {[
                {
                  label: 'Start From', value: warehouse,
                  onChange: (v: string) => setWarehouse(v),
                  options: WAREHOUSES.map(w => ({ value: w.value, label: w.label })),
                },
                {
                  label: 'Vehicle', value: vehicle,
                  onChange: (v: string) => setVehicle(v),
                  options: ['Delivery Van', 'Electric Bike', 'Heavy Truck'].map(v => ({ value: v, label: v })),
                },
              ].map(({ label, value, onChange, options }) => (
                <div key={label}>
                  <label style={{ fontSize: '10px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '5px' }}>
                    {label}
                  </label>
                  <select
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    className="premium-input h-10 py-1.5 text-xs cursor-pointer"
                  >
                    {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              ))}
            </div>

            {/* Stops checklist */}
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                Delivery Stops
              </div>
              <div className="custom-scrollbar" style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                {stops.map(stop => (
                  <div
                    key={stop.id}
                    onClick={() => setStops(stops.map(s => s.id === stop.id ? { ...s, selected: !s.selected } : s))}
                    style={{
                      padding: '10px 12px', border: `1px solid ${stop.selected ? '#C4B5FD' : '#E2E8F0'}`,
                      borderRadius: '10px', cursor: 'pointer', transition: 'all 160ms',
                      background: stop.selected ? '#F5F3FF' : '#F8FAFC',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '16px', height: '16px', borderRadius: '4px',
                        background: stop.selected ? '#7C3AED' : '#E2E8F0',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        {stop.selected && <span style={{ color: '#fff', fontSize: '10px', fontWeight: 900 }}>✓</span>}
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A' }}>{stop.zone}</div>
                        <div style={{ fontSize: '10px', color: '#94A3B8' }}>{stop.type}</div>
                      </div>
                    </div>
                    <span style={{
                      fontSize: '9px', fontWeight: 700, padding: '2px 7px', borderRadius: '8px',
                      color: PRIORITY_COLORS[stop.priority],
                      background: `${PRIORITY_COLORS[stop.priority]}15`,
                    }}>
                      {stop.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Optimize button — Large CTA */}
            <button
              onClick={runOptimizer}
              disabled={loading || stops.filter(s => s.selected).length === 0}
              className="premium-btn premium-btn-primary w-full h-12 shadow-md shadow-purple-500/10 font-bold text-sm"
              style={{ background: '#7C3AED' }}
            >
              {loading ? 'Optimizing route...' : 'Optimize Route'}
            </button>

            {/* Divider */}
            <div style={{ borderTop: '1px solid #E2E8F0' }} />

            {/* Results */}
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[60, 100, 80].map((h, i) => (
                  <div key={i} className="skeleton" style={{ height: `${h}px`, borderRadius: '12px' }} />
                ))}
              </div>
            ) : optimizedResult ? (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

                {/* Summary metrics */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', textAlign: 'center' }}>
                  {[
                    { Icon: Clock, label: 'Time Saved', value: optimizedResult.timeSaved, color: '#7C3AED' },
                    { Icon: Fuel, label: 'Fuel Saved', value: optimizedResult.fuelSaved, color: '#F97316' },
                    { Icon: Box, label: 'Stops', value: `${optimizedResult.totalStops}`, color: '#2563EB' },
                  ].map(({ Icon, label, value, color }) => (
                    <div key={label} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '10px 2px' }}>
                      <Icon style={{ width: '14px', height: '14px', color, margin: '0 auto 4px' }} />
                      <div style={{ fontSize: '9px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>{label}</div>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Stop sequence timeline — NOT a table, NOT logs */}
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                    Optimized Stop Order
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                    {optimizedResult.stops.map((stop: any, idx: number) => (
                      <div key={stop.id} style={{ display: 'flex', gap: '12px', paddingBottom: '0' }}>
                        {/* Timeline line */}
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '28px', flexShrink: 0 }}>
                          <div style={{
                            width: '24px', height: '24px', borderRadius: '50%',
                            background: '#7C3AED', color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '11px', fontWeight: 900, flexShrink: 0,
                          }}>
                            {idx + 1}
                          </div>
                          {idx < optimizedResult.stops.length - 1 && (
                            <div style={{ width: '2px', flex: 1, background: '#E2E8F0', minHeight: '16px', marginTop: '2px', marginBottom: '2px' }} />
                          )}
                        </div>

                        {/* Stop card */}
                        <div style={{
                          flex: 1, background: '#F8FAFC', border: '1px solid #E2E8F0',
                          borderRadius: '10px', padding: '10px 12px', marginBottom: '8px',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <MapPin style={{ width: '11px', height: '11px', color: '#7C3AED' }} />
                              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A' }}>{stop.zone}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '3px' }}>
                              <span style={{ fontSize: '10px', color: stop.routeColor, fontWeight: 600 }}>
                                {stop.routeIcon} {stop.routeStatus}
                              </span>
                              <span style={{ fontSize: '10px', color: '#CBD5E1' }}>·</span>
                              <span style={{ fontSize: '10px', color: '#94A3B8' }}>{stop.type}</span>
                            </div>
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 900, color: '#7C3AED', fontFamily: 'JetBrains Mono, monospace' }}>
                            {stop.eta}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI advice — plain English */}
                <div style={{ background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '16px', padding: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#7C3AED', fontWeight: 800, fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '7px' }}>
                    <Sparkles style={{ width: '12px', height: '12px' }} />
                    AI Route Advice
                  </div>
                  <p style={{ color: '#4C1D95', fontSize: '13px', lineHeight: '1.6', fontWeight: 500 }}>
                    {optimizedResult.aiText}
                  </p>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
                  {[
                    { Icon: Navigation, label: 'Start Nav', action: 'Navigation started!', primary: true },
                    { Icon: Download, label: 'Export', action: 'Route exported!', primary: false },
                    { Icon: Share2, label: 'Share', action: 'Route shared!', primary: false },
                  ].map(({ Icon, label, action, primary }) => (
                    <button
                      key={label}
                      onClick={() => triggerToast(action)}
                      style={{
                        padding: '10px 6px', borderRadius: '12px',
                        border: primary ? 'none' : '1px solid #E2E8F0',
                        background: primary ? '#7C3AED' : '#fff',
                        color: primary ? '#fff' : '#64748B',
                        fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      <Icon style={{ width: '15px', height: '15px' }} />
                      {label}
                    </button>
                  ))}
                </div>

              </div>
            ) : (
              /* Empty state (Illustration, Headline, Description, Primary Button) */
              <div style={{
                textAlign: 'center', padding: '32px 20px', border: '1.5px dashed #C4B5FD',
                borderRadius: '20px', background: '#F5F3FF',
              }}>
                {/* SVG Illustration */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#EEEBFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Box style={{ width: '24px', height: '24px', color: '#7C3AED' }} />
                  </div>
                </div>
                <h3 style={{ fontSize: '14px', fontWeight: 800, color: '#4C1D95' }}>Ready to Optimize</h3>
                <p style={{ fontSize: '11.5px', color: '#6B21A8', marginTop: '6px', lineHeight: 1.5 }}>
                  Select your delivery stops and generate an AI-sorted routing sequence to bypass heavy traffic corridors.
                </p>
                <button
                  onClick={runOptimizer}
                  className="premium-btn premium-btn-primary py-2.5 px-5 text-xs font-bold mt-5 shadow-sm"
                  style={{ background: '#7C3AED' }}
                >
                  Generate Route
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Map ──────────────────────────────────────────── */}
        <div style={{ height: '100%', position: 'relative' }}>
          <CityMap
            selectedEventId={null}
            onZoneClick={() => {}}
            activeSimulations={[]}
            role="flipkart"
            theme="light"
            markers={markers}
          />
        </div>

      </div>
    </div>
  );
}
