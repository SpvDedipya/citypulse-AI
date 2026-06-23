import { useState } from 'react';
import {
  User, Navigation, Share2, Bookmark,
  AlertCircle, Sparkles, MapPin, Clock, Zap, CloudSun
} from 'lucide-react';
import CityMap from '../components/CityMap';
import NavRail from '../components/NavRail';
import rawEvents from '../data/generatedEvents.json';
import cityData from '../data/cityIntelligence.json';

interface Event {
  event_id: string;
  event_type: string;
  event_cause: string;
  zone: string;
  corridor: string;
  status: string;
  severity: string;
  requires_road_closure: boolean;
}

// Bengaluru zones only — city lock enforced
const BENGALURU_ZONES = [
  'Koramangala', 'Indiranagar', 'Whitefield', 'Central', 'Yeshwanthpura',
  'Banashankari', 'Hebbal', 'Electronic City', 'Peenya', 'HSR Layout',
  'Jayanagar', 'Rajajinagar', 'Malleswaram', 'Yelahanka', 'Marathahalli',
];

// Human-readable event label
function humanCause(event_cause: string): string {
  const c = (event_cause || '').toLowerCase();
  if (c.includes('accident')) return 'Road accident ahead';
  if (c.includes('breakdown')) return 'Vehicle breakdown';
  if (c.includes('tree')) return 'Tree fallen on road';
  if (c.includes('flood') || c.includes('water')) return 'Waterlogging reported';
  if (c.includes('pothole')) return 'Road damage ahead';
  if (c.includes('construction')) return 'Road work in progress';
  return 'Traffic disruption';
}

// Traffic condition label (no ML terms)
function trafficCondition(delayMins: number, hasRoadClosed: boolean): { label: string; color: string } {
  if (hasRoadClosed) return { label: 'Road Blocked Ahead', color: '#EF4444' };
  if (delayMins > 10) return { label: 'Heavy Traffic', color: '#EF4444' };
  if (delayMins > 4) return { label: 'Moderate Traffic', color: '#F59E0B' };
  return { label: 'Clear Route', color: '#22C55E' };
}

// AI recommendation — 1–2 plain English sentences
function getAIRecommendation(delay: number, roadClosed: boolean, routeIncidentCauses: string[]): string {
  if (roadClosed) {
    return 'An accident has blocked a road ahead. AI has found an alternate route that saves approximately 12 minutes.';
  }
  if (delay > 10) {
    const cause = routeIncidentCauses[0] ? humanCause(routeIncidentCauses[0]) + ' is causing delays.' : 'Heavy traffic is causing delays.';
    return `${cause} Take the alternate route to save ${delay} minutes.`;
  }
  if (delay > 0) {
    return `Moderate traffic ahead near your route. The standard route is usable with a small ${delay}-minute delay.`;
  }
  return 'The road ahead is clear with light traffic. Your route is the fastest option right now.';
}

export default function CitizenDashboard() {
  const events = (rawEvents as Event[]).slice(0, 300);

  const [startPoint, setStartPoint] = useState('');
  const [endPoint, setEndPoint] = useState('');
  const [vehicle, setVehicle] = useState('Car');
  const [departureTime, setDepartureTime] = useState('Now');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [cityLockMsg, setCityLockMsg] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Bengaluru-only zones from data
  const zones = Array.from(new Set([
    ...cityData.riskZones.map(z => z.zone),
    ...BENGALURU_ZONES,
  ])).filter(z => z && z !== 'Non-corridor').sort();

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCityLockMsg('');

    if (!startPoint || !endPoint) {
      triggerToast('Please select your starting point and destination');
      return;
    }
    if (startPoint === endPoint) {
      triggerToast('Origin and destination are the same');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const routeIncidents = events.filter(ev =>
        (ev.zone.toLowerCase().includes(startPoint.toLowerCase()) ||
         ev.zone.toLowerCase().includes(endPoint.toLowerCase())) &&
        ev.status === 'active'
      );
      const roadClosed = routeIncidents.some(ev => ev.requires_road_closure);

      let baseTime = 14;
      let delay = 0;
      routeIncidents.forEach(ev => {
        if (ev.severity === 'HIGH') delay += 8;
        else delay += 3;
      });

      if (vehicle === 'Bike' || vehicle === 'Cycling') {
        baseTime = Math.max(8, Math.round((baseTime + delay) * 0.72));
        delay = Math.round(delay * 0.5);
      } else if (vehicle === 'Walk') {
        baseTime = 48; delay = 0;
      }

      const tc = trafficCondition(delay, roadClosed);
      const causes = routeIncidents.map(e => e.event_cause);
      const aiText = getAIRecommendation(delay, roadClosed, causes);

      let fuel = '0.0L';
      if (vehicle === 'Car') fuel = `${((baseTime + delay) * 0.05).toFixed(1)}L`;
      else if (vehicle === 'Bike' || vehicle === 'Auto') fuel = `${((baseTime + delay) * 0.025).toFixed(1)}L`;

      setResult({
        travelTime: `${baseTime + delay} mins`,
        distance: `${(5 + Math.random() * 4).toFixed(1)} km`,
        trafficLabel: tc.label,
        trafficColor: tc.color,
        safetyMsg: roadClosed ? 'Use alternate route' : 'Safe to travel',
        safetyColor: roadClosed ? '#EF4444' : '#22C55E',
        weather: 'Partly Cloudy · 29°C',
        fuelEstimate: fuel,
        aiAdvice: aiText,
        alerts: routeIncidents.slice(0, 2).map(ev => humanCause(ev.event_cause)),
      });
      setLoading(false);
      triggerToast('Route calculated!');
    }, 500);
  };

  const handleQuickSearch = () => {
    setStartPoint('Koramangala');
    setEndPoint('Indiranagar');
    setVehicle('Car');
    setDepartureTime('Now');
    setTimeout(() => {
      setLoading(true);
      setTimeout(() => {
        setResult({
          travelTime: '18 mins',
          distance: '4.2 km',
          trafficLabel: 'Moderate Traffic',
          trafficColor: '#F59E0B',
          safetyMsg: 'Safe to travel',
          safetyColor: '#22C55E',
          weather: 'Partly Cloudy · 29°C',
          fuelEstimate: '0.9L',
          aiAdvice: 'Traffic is building up on 100 Feet Road. Taking the inner lane via CMH Road saves about 4 minutes.',
          alerts: [],
        });
        setLoading(false);
        triggerToast('Quick route loaded!');
      }, 350);
    }, 100);
  };

  return (
    <div className="flex h-screen w-full font-sans" style={{ background: '#F8FAFC', color: '#0F172A' }}>
      <NavRail />

      {/* Toast */}
      {showToast && (
        <div className="success-toast animate-fade-in">{toastMessage}</div>
      )}

      <div className="flex-1 overflow-hidden" style={{ display: 'grid', gridTemplateColumns: '30% 70%' }}>

        {/* ── LEFT PANEL: Route Planner ─────────────────────────────── */}
        <div style={{
          background: '#FFFFFF', borderRight: '1px solid #E2E8F0',
          display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
          boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
        }}>

          {/* Header */}
          <div style={{ padding: '20px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '12px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User style={{ width: '18px', height: '18px', color: '#2563EB' }} />
            </div>
            <div>
              <h2 style={{ fontWeight: 800, fontSize: '14px', color: '#0F172A' }}>Route Planner</h2>
              <p style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 500 }}>Bengaluru · Safe Route Finder</p>
            </div>
          </div>

          {/* Scrollable form + results */}
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>

            {/* City lock message */}
            {cityLockMsg && (
              <div style={{
                background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '12px',
                padding: '12px', marginBottom: '16px', fontSize: '12px', color: '#92400E', fontWeight: 600,
              }}>
                ℹ️ {cityLockMsg}
              </div>
            )}

            <form onSubmit={handleSearch} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

              {/* Origin */}
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
                  From
                </label>
                <div style={{ position: 'relative' }}>
                  <MapPin style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: '#2563EB', zIndex: 10 }} />
                  <select
                    value={startPoint}
                    onChange={e => setStartPoint(e.target.value)}
                    className="premium-input pl-11 h-12 py-3 cursor-pointer"
                  >
                    <option value="">Select starting point</option>
                    {zones.map(z => <option key={z} value={z}>{z}</option>)}
                  </select>
                </div>
              </div>

              {/* Destination */}
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
                  To
                </label>
                <div style={{ position: 'relative' }}>
                  <MapPin style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: '#22C55E', zIndex: 10 }} />
                  <select
                    value={endPoint}
                    onChange={e => setEndPoint(e.target.value)}
                    className="premium-input pl-11 h-12 py-3 cursor-pointer"
                  >
                    <option value="">Select destination</option>
                    {zones.map(z => <option key={z} value={z}>{z}</option>)}
                  </select>
                </div>
              </div>

              {/* Vehicle + Departure time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
                    Vehicle
                  </label>
                  <select
                    value={vehicle}
                    onChange={e => setVehicle(e.target.value)}
                    className="premium-input h-11 py-2 text-xs cursor-pointer"
                  >
                    {['Car', 'Bike', 'Auto', 'Bus', 'Walk', 'Cycling'].map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
                    Depart
                  </label>
                  <select
                    value={departureTime}
                    onChange={e => setDepartureTime(e.target.value)}
                    className="premium-input h-11 py-2 text-xs cursor-pointer"
                  >
                    <option value="Now">Now</option>
                    <option value="30">In 30 min</option>
                    <option value="60">In 1 hour</option>
                  </select>
                </div>
              </div>

              {/* Search button */}
              <button
                type="submit"
                disabled={loading}
                className="premium-btn premium-btn-primary w-full h-12 text-sm font-bold shadow-md shadow-blue-500/10"
              >
                {loading ? 'Finding Best Route...' : 'Find Route'}
              </button>
            </form>

            {/* Divider */}
            <div style={{ borderTop: '1px solid #E2E8F0', margin: '20px 0' }} />

            {/* Results or skeleton or empty */}
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[80, 120, 60].map((h, i) => (
                  <div key={i} className="skeleton" style={{ height: `${h}px`, borderRadius: '12px' }} />
                ))}
              </div>
            ) : result ? (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

                {/* Primary metrics — 3 cards (Travel Time, Distance, Fuel) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {[
                    { Icon: Clock, label: 'Travel Time', value: result.travelTime, color: '#2563EB' },
                    { Icon: MapPin, label: 'Distance', value: result.distance, color: '#7C3AED' },
                    { Icon: Fuel, label: 'Fuel Est.', value: result.fuelEstimate || '0.0L', color: '#F97316' },
                  ].map(({ Icon, label, value, color }) => (
                    <div key={label} style={{
                      background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px',
                      padding: '10px 4px', textAlign: 'center',
                    }}>
                      <Icon className="w-4 h-4 mx-auto mb-1" style={{ color }} />
                      <div style={{ fontSize: '8.5px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Route status rows (Traffic, Weather) */}
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    { Icon: Zap, label: 'Traffic', value: result.trafficLabel, color: result.trafficColor },
                    { Icon: CloudSun, label: 'Weather', value: result.weather, color: '#64748B' },
                  ].map(({ Icon, label, value, color }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#64748B', fontWeight: 600 }}>
                        <Icon style={{ width: '13px', height: '13px' }} />
                        {label}
                      </div>
                      <span style={{ color, fontWeight: 700, fontSize: '12px' }}>{value}</span>
                    </div>
                  ))}
                </div>

                {/* AI Advice — plain English only */}
                <div style={{
                  background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '16px', padding: '14px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2563EB', fontWeight: 800, fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '7px' }}>
                    <Sparkles style={{ width: '12px', height: '12px' }} />
                    AI Advice
                  </div>
                  <p style={{ color: '#1E3A8A', fontSize: '13px', lineHeight: '1.6', fontWeight: 500 }}>
                    {result.aiAdvice}
                  </p>
                </div>

                {/* Actions */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
                  {[
                    { Icon: Navigation, label: 'Navigate', primary: true, action: 'Navigation started!' },
                    { Icon: Share2, label: 'Share', primary: false, action: 'Route link copied!' },
                    { Icon: Bookmark, label: 'Save', primary: false, action: 'Route saved!' },
                  ].map(({ Icon, label, primary, action }) => (
                    <button
                      key={label}
                      onClick={() => triggerToast(action)}
                      style={{
                        padding: '10px 6px', borderRadius: '12px', border: primary ? 'none' : '1px solid #E2E8F0',
                        background: primary ? '#2563EB' : '#fff', color: primary ? '#fff' : '#64748B',
                        fontSize: '10px', fontWeight: 700, cursor: 'pointer',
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
                textAlign: 'center', padding: '32px 20px', border: '1.5px dashed #E2E8F0',
                borderRadius: '20px', background: '#F8FAFC',
              }}>
                {/* SVG Illustration */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Navigation style={{ width: '24px', height: '24px', color: '#2563EB' }} />
                  </div>
                </div>
                <h3 style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>No Route Planned</h3>
                <p style={{ fontSize: '11.5px', color: '#64748B', marginTop: '6px', lineHeight: 1.5 }}>
                  Enter your starting point and destination in Bengaluru to receive live, AI-optimized travel routes.
                </p>
                <button
                  onClick={handleQuickSearch}
                  className="premium-btn premium-btn-primary py-2.5 px-5 text-xs font-bold mt-5 shadow-sm"
                >
                  Load Demo Route
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Map (75%) ──────────────────────────────────────── */}
        <div style={{ height: '100%', position: 'relative' }}>
          <CityMap
            selectedEventId={null}
            onZoneClick={(name) => {
              if (!startPoint) {
                setStartPoint(name);
                triggerToast(`Starting from ${name}`);
              } else {
                setEndPoint(name);
                triggerToast(`Destination set to ${name}`);
              }
            }}
            activeSimulations={[]}
            role="citizen"
            theme="light"
          />
        </div>

      </div>
    </div>
  );
}
