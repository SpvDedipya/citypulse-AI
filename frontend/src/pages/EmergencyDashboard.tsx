import { useState, useEffect } from 'react';
import {
  Flame, Siren, Building2,
  Shield, Sparkles, Navigation, AlertTriangle, Clock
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
  risk_score: number;
  severity: string;
  requires_road_closure: boolean;
  priority: string;
  explanation?: string[];
}

// Human-readable incident type — no raw ML output
function humanIncidentType(event_cause: string, event_type: string): string {
  const c = (event_cause || '').toLowerCase();
  if (c.includes('accident')) return 'Road Accident';
  if (c.includes('breakdown')) return 'Vehicle Breakdown';
  if (c.includes('tree')) return 'Tree Fall on Road';
  if (c.includes('flood') || c.includes('water')) return 'Waterlogging';
  if (c.includes('fire')) return 'Fire Incident';
  if (c.includes('construction')) return 'Road Construction';
  if (c.includes('others')) return 'Traffic Disruption';
  const t = (event_type || '').toLowerCase();
  if (t.includes('accident')) return 'Road Accident';
  if (t.includes('breakdown')) return 'Vehicle Breakdown';
  return 'Critical Incident';
}

export default function EmergencyDashboard() {
  const events = (rawEvents as Event[]).slice(0, 300);
  const criticalEvents = events.filter(e => e.severity === 'HIGH' && e.status === 'active');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedEvent = criticalEvents[selectedIdx] || criticalEvents[0];
  const selectedEventId = selectedEvent?.event_id || null;

  // Golden Hour countdown
  const [timeLeft, setTimeLeft] = useState(2100);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  useEffect(() => {
    setTimeLeft(Math.floor(Math.random() * 1200) + 1500);
  }, [selectedIdx]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isUrgent = timeLeft < 600; // < 10 mins = urgent

  const hospitals = [
    { name: 'Manipal Hospital', beds: 14, status: 'AVAILABLE', distance: '1.2 km', icu: 4 },
    { name: "St. John's Medical", beds: 4, status: 'CRITICAL', distance: '2.8 km', icu: 1 },
    { name: 'Fortis Cunningham', beds: 22, status: 'AVAILABLE', distance: '3.4 km', icu: 8 },
  ];

  const ambulances = [
    { id: 'AMB-01', status: 'Dispatched', eta: '4 min', crew: 'Dr. Sharma + 2' },
    { id: 'AMB-02', status: 'En Route', eta: '8 min', crew: 'Dr. Reddy + 1' },
  ];

  const markers = [
    { lat: 12.979, lon: 77.591, label: 'Fortis Hospital', color: '#EF4444' },
    { lat: 12.934, lon: 77.624, label: "St. John's Hospital", color: '#EF4444' },
    { lat: 12.971, lon: 77.641, label: 'Manipal Hospital', color: '#EF4444' },
    { lat: 13.027, lon: 77.538, label: 'AMB-01 Dispatch', color: '#F59E0B' },
    { lat: 12.924, lon: 77.552, label: 'AMB-02 En Route', color: '#F59E0B' },
  ];

  return (
    <div className="flex h-screen w-full font-sans" style={{ background: '#FFF8F8', color: '#0F172A' }} data-role="emergency">
      <NavRail />

      {/* Toast */}
      {showToast && (
        <div className="success-toast animate-fade-in" style={{ background: '#EF4444' }}>
          {toastMessage}
        </div>
      )}

      <div className="flex-1 overflow-hidden" style={{ display: 'grid', gridTemplateColumns: '320px 1fr' }}>

        {/* ── LEFT PANEL: Emergency Dispatch ───────────────────────── */}
        <div style={{
          background: '#FFFFFF', borderRight: '1px solid #FEE2E2',
          display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
          boxShadow: '2px 0 8px rgba(239,68,68,0.06)',
        }}>

          {/* Header */}
          <div style={{ padding: '18px 20px', borderBottom: '1px solid #FEE2E2', background: '#FFF1F2', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pulse 2s ease-in-out infinite' }}>
              <Flame style={{ width: '18px', height: '18px', color: '#EF4444' }} />
            </div>
            <div>
              <h2 style={{ fontWeight: 800, fontSize: '14px', color: '#0F172A' }}>Emergency Dispatch</h2>
              <p style={{ fontSize: '11px', color: '#EF4444', fontWeight: 600 }}>
                {criticalEvents.length} Critical Incident{criticalEvents.length !== 1 ? 's' : ''} Active
              </p>
            </div>
          </div>

          <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

            {selectedEvent ? (
              <>
                {/* Golden Hour Clock */}
                <div style={{
                  background: isUrgent ? '#FEF2F2' : '#FFF7ED',
                  border: `1px solid ${isUrgent ? '#FCA5A5' : '#FED7AA'}`,
                  borderRadius: '14px', padding: '10px 12px', textAlign: 'center',
                }}>
                  <div style={{ fontSize: '9px', color: isUrgent ? '#DC2626' : '#C2410C', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                    ⏱ Golden Hour Remaining
                  </div>
                  <div style={{
                    fontSize: '28px', fontWeight: 900, fontFamily: 'JetBrains Mono, monospace',
                    color: isUrgent ? '#DC2626' : '#EA580C', letterSpacing: '0.05em', lineHeight: 1.1,
                  }}>
                    {formatTime(timeLeft)}
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748B', marginTop: '4px', fontWeight: 600 }}>
                    {humanIncidentType(selectedEvent.event_cause, selectedEvent.event_type)} · {selectedEvent.zone}
                  </div>
                </div>

                {/* Dispatch info row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '6px', textAlign: 'center' }}>
                  {[
                    { label: 'Hospital', value: 'Manipal' },
                    { label: 'Ambulance', value: 'AMB-01' },
                    { label: 'ETA', value: '4 min' },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '6px 2px' }}>
                      <div style={{ fontSize: '8px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
                      <div style={{ fontSize: '11px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Action buttons (2x2 Grid) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  {[
                    { label: 'Clear Corridor', icon: Siren, primary: true, action: 'Corridor cleared for ambulance!' },
                    { label: 'Contact Hospital', icon: Building2, primary: false, action: 'Hospital alerted!' },
                    { label: 'Notify Police', icon: Shield, primary: false, action: 'Police notified!' },
                    { label: 'Navigate Route', icon: Navigation, primary: false, action: 'Navigation started!' },
                  ].map(({ label, icon: Icon, primary, action }) => (
                    <button
                      key={label}
                      onClick={() => triggerToast(action)}
                      style={{
                        padding: '8px 4px', borderRadius: '10px', border: primary ? 'none' : '1px solid #FEE2E2',
                        background: primary ? '#EF4444' : '#FFF1F2', color: primary ? '#fff' : '#EF4444',
                        fontSize: '10px', fontWeight: 700, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
                        fontFamily: 'Inter, sans-serif', transition: 'all 160ms',
                      }}
                    >
                      <Icon style={{ width: '12px', height: '12px' }} />
                      {label}
                    </button>
                  ))}
                </div>

                {/* AI Clearance Strategy — plain English, compact */}
                <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '12px', padding: '10px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontWeight: 800, fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '4px' }}>
                    <Sparkles style={{ width: '11px', height: '11px' }} />
                    AI Clearance Strategy
                  </div>
                  <p style={{ color: '#7F1D1D', fontSize: '11px', lineHeight: '1.4', fontWeight: 550 }}>
                    {selectedEvent.requires_road_closure
                      ? 'Fastest corridor activated. Traffic is pre-cleared to reach hospital in under 5 minutes.'
                      : 'Clear path available. Ambulance dispatched and navigating around the incident zone.'}
                  </p>
                </div>

                {/* Hospital availability — top 2 only */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Building2 style={{ width: '12px', height: '12px', color: '#EF4444' }} />
                    <span style={{ fontSize: '9.5px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Nearest Hospitals
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {hospitals.slice(0, 2).map((h) => (
                      <div key={h.name} style={{
                        background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px',
                        padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      }}>
                        <div>
                          <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0F172A' }}>{h.name}</div>
                          <div style={{ fontSize: '9.5px', color: '#94A3B8', marginTop: '1px' }}>{h.distance} · ICU: {h.icu} beds</div>
                        </div>
                        <div style={{
                          fontSize: '9.5px', fontWeight: 800, padding: '2px 6px', borderRadius: '6px',
                          background: h.status === 'AVAILABLE' ? '#D1FAE5' : '#FEE2E2',
                          color: h.status === 'AVAILABLE' ? '#065F46' : '#DC2626',
                          border: `1px solid ${h.status === 'AVAILABLE' ? '#A7F3D0' : '#FECACA'}`,
                        }}>
                          {h.beds} beds
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ambulance tracker — top 1 only */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Clock style={{ width: '12px', height: '12px', color: '#F59E0B' }} />
                    <span style={{ fontSize: '9.5px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Active Ambulance
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {ambulances.slice(0, 1).map((a) => (
                      <div key={a.id} style={{
                        background: '#FFFBEB', border: '1px solid #FEF3C7', borderRadius: '10px',
                        padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      }}>
                        <div>
                          <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#92400E' }}>{a.id} — {a.status}</div>
                          <div style={{ fontSize: '9.5px', color: '#B45309', marginTop: '1px' }}>{a.crew}</div>
                        </div>
                        <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#D97706' }}>ETA {a.eta}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* Empty state (Illustration, Headline, Description, Primary Button) */
              <div style={{
                textAlign: 'center', padding: '32px 16px', border: '1.5px dashed #FEE2E2',
                borderRadius: '16px', background: '#FFF8F8',
              }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AlertTriangle style={{ width: '22px', height: '22px', color: '#EF4444' }} />
                  </div>
                </div>
                <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A' }}>No Critical Alerts</h3>
                <p style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', lineHeight: 1.4 }}>
                  There are no high-priority traffic incidents or emergency dispatches active right now.
                </p>
                <button
                  onClick={() => triggerToast('Live feed refreshed')}
                  className="premium-btn premium-btn-primary py-2 px-4 text-xs font-bold mt-4 shadow-sm"
                  style={{ background: '#EF4444' }}
                >
                  Refresh Feed
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Map with incident overlay ─────────────────────── */}
        <div style={{ height: '100%', position: 'relative' }}>
          <CityMap
            selectedEventId={selectedEventId}
            onZoneClick={() => {}}
            activeSimulations={[]}
            role="emergency"
            theme="light"
            markers={markers}
          />

          {/* Map overlay: ETA + Status card */}
          {selectedEvent && (
            <div style={{
              position: 'absolute', bottom: '16px', right: '16px',
              background: 'rgba(255,255,255,0.97)', border: '1px solid #FEE2E2',
              borderRadius: '18px', padding: '16px 20px', zIndex: 20,
              boxShadow: '0 8px 24px rgba(239,68,68,0.12)', width: '340px',
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px', textAlign: 'center', marginBottom: '14px' }}>
                {[
                  { label: 'Arrival ETA', value: '4 min', color: '#DC2626' },
                  { label: 'Triage Level', value: 'Red', color: '#DC2626' },
                  { label: 'Corridor', value: selectedEvent.requires_road_closure ? 'Cleared' : 'Open', color: '#16A34A' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ background: '#FFF8F8', border: '1px solid #FEE2E2', borderRadius: '10px', padding: '8px 4px' }}>
                    <div style={{ fontSize: '9px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>{label}</div>
                    <div style={{ fontSize: '14px', fontWeight: 900, color, marginTop: '3px' }}>{value}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '12px', padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#DC2626', fontWeight: 800, fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '6px' }}>
                  <Sparkles style={{ width: '11px', height: '11px' }} />
                  AI Routing
                </div>
                <p style={{ color: '#7F1D1D', fontSize: '12px', lineHeight: 1.6, fontWeight: 500 }}>
                  Fastest corridor activated for ambulance movement. Traffic ahead has been pre-cleared and saves 11 minutes.
                </p>
              </div>
            </div>
          )}

          {/* Critical incident selector (if multiple) */}
          {criticalEvents.length > 1 && (
            <div style={{
              position: 'absolute', top: '16px', left: '16px',
              background: 'rgba(255,255,255,0.96)', border: '1px solid #FEE2E2',
              borderRadius: '14px', padding: '10px 14px', zIndex: 20,
              boxShadow: '0 4px 12px rgba(239,68,68,0.1)',
            }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', marginBottom: '8px' }}>
                Critical Incidents
              </div>
              {criticalEvents.slice(0, 4).map((ev, i) => (
                <button
                  key={ev.event_id}
                  onClick={() => setSelectedIdx(i)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '6px 8px', borderRadius: '8px', marginBottom: '4px',
                    background: selectedIdx === i ? '#FEF2F2' : 'transparent',
                    border: selectedIdx === i ? '1px solid #FECACA' : '1px solid transparent',
                    cursor: 'pointer', fontSize: '11px', fontWeight: 600,
                    color: selectedIdx === i ? '#DC2626' : '#475569',
                    fontFamily: 'Inter, sans-serif',
                  }}
                >
                  {humanIncidentType(ev.event_cause, ev.event_type)} · {ev.zone}
                </button>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
