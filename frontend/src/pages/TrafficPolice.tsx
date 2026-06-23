import { useState, useEffect } from 'react';
import {
  Shield, AlertCircle, Sparkles,
  Siren, Activity, Clock, MapPin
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
  classification_reasons?: string[];
}

// ─── Human-readable event labels (no raw ML output) ──────────────────
function humanEventLabel(event_cause: string, event_type: string): string {
  const cause = (event_cause || '').toLowerCase();
  const type = (event_type || '').toLowerCase();
  if (cause.includes('block') || type.includes('block')) return 'Road Block';
  if (cause.includes('breakdown') || type.includes('breakdown')) return 'Vehicle Breakdown';
  if (cause.includes('flood') || cause.includes('water') || type.includes('flood')) return 'Flooding';
  if (cause.includes('construction') || type.includes('construction')) return 'Construction';
  if (cause.includes('accident') || type.includes('accident')) return 'Accident';
  return 'Traffic Disruption';
}

// Priority badge color — no raw text
function priorityColor(priority: string): string {
  if (priority?.toLowerCase() === 'high') return '#EF4444';
  if (priority?.toLowerCase() === 'medium') return '#F59E0B';
  return '#22C55E';
}

// Human-friendly priority labels
function priorityLabel(priority: string): string {
  if (priority?.toLowerCase() === 'high') return 'Urgent';
  if (priority?.toLowerCase() === 'medium') return 'Moderate';
  return 'Low';
}

// Simple English AI suggestion (max 2 sentences, no ML language)
function getAISuggestion(event: Event): string {
  const cause = (event.event_cause || '').toLowerCase();
  const type = (event.event_type || '').toLowerCase();
  if (cause.includes('accident') || type.includes('accident')) {
    return event.requires_road_closure
      ? 'An accident has blocked this road. Dispatch a patrol and divert traffic.'
      : 'An accident is causing minor congestion. Send a clearance unit to restore flow.';
  }
  if (cause.includes('breakdown') || type.includes('breakdown')) {
    return 'A broken-down vehicle is obstructing traffic. Deploy a towing unit to clear the lane.';
  }
  if (cause.includes('tree') || cause.includes('fall')) {
    return 'A fallen tree blocks the road. Coordinate with municipal crews to clear it.';
  }
  if (cause.includes('flood') || cause.includes('water') || type.includes('flood')) {
    return 'Waterlogging is making this route impassable. Divert vehicles via an alternate corridor.';
  }
  if (cause.includes('construction') || type.includes('construction')) {
    return 'Road construction work is underway. Expect delays and maintain signal control.';
  }
  return 'Heavy traffic is building up ahead. Suggest alternate routes to save travel time.';
}

export default function TrafficPolice() {
  const events = (rawEvents as Event[]).slice(0, 300);

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  const activeIncidents = events.filter(e => e.status === 'active');
  const filteredEvents = activeIncidents.filter(e => {
    const matchesSearch =
      e.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      humanEventLabel(e.event_cause, e.event_type).toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = priorityFilter === 'all' || e.priority?.toLowerCase() === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  const selectedEvent = events.find(e => e.event_id === selectedEventId) || filteredEvents[0];

  useEffect(() => {
    if (filteredEvents.length > 0 && !selectedEventId) {
      setSelectedEventId(filteredEvents[0].event_id);
    }
  }, []);

  const handleAction = (actionName: string) => {
    if (!selectedEvent) {
      triggerToast('Select an incident first');
      return;
    }
    triggerToast(`${actionName} — directive sent successfully`);
  };

  // Stats derived from real data
  const highPriorityCount = activeIncidents.filter(e => e.priority?.toLowerCase() === 'high').length;


  return (
    <div className="flex h-screen w-full font-sans" style={{ background: '#0F172A', color: '#F8FAFC' }} data-role="police">
      <NavRail />

      {/* Toast */}
      {showToast && (
        <div className="success-toast animate-fade-in" style={{ background: '#22C55E' }}>
          {toastMessage}
        </div>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Core 3-panel layout */}
        <div className="flex-1 grid overflow-hidden" style={{ gridTemplateColumns: '280px 1fr 280px' }}>

          {/* ── LEFT PANEL: Incident Cards ─────────────────────────── */}
          <div style={{ background: '#0F172A', borderRight: '1px solid #1E293B', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

            {/* Header */}
            <div style={{ padding: '20px', borderBottom: '1px solid #1E293B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Shield style={{ width: '16px', height: '16px', color: '#3B82F6' }} />
                <span style={{ fontWeight: 800, fontSize: '13px' }}>Active Incidents</span>
                <span style={{ marginLeft: 'auto', background: '#1E293B', color: '#94A3B8', borderRadius: '20px', padding: '2px 8px', fontSize: '10px', fontWeight: 700 }}>
                  {filteredEvents.length}
                </span>
              </div>

              {/* Search */}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by zone or type..."
                style={{
                  width: '100%', background: '#1E293B', border: '1px solid #334155',
                  borderRadius: '10px', padding: '8px 12px', fontSize: '12px',
                  color: '#F1F5F9', outline: 'none', marginBottom: '10px',
                  fontFamily: 'Inter, sans-serif'
                }}
              />

              {/* Priority filter pills */}
              <div style={{ display: 'flex', gap: '6px' }}>
                {['all', 'high', 'medium'].map(lvl => (
                  <button
                    key={lvl}
                    onClick={() => setPriorityFilter(lvl)}
                    style={{
                      padding: '4px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 700,
                      cursor: 'pointer', border: 'none',
                      background: priorityFilter === lvl ? '#3B82F6' : '#1E293B',
                      color: priorityFilter === lvl ? '#fff' : '#94A3B8',
                    }}
                  >
                    {lvl === 'all' ? 'All' : lvl === 'high' ? 'Urgent' : 'Moderate'}
                  </button>
                ))}
              </div>
            </div>

            {/* Incident card list — max-height 320px with internal scrolling */}
            <div 
              className="custom-scrollbar" 
              style={{ 
                maxHeight: '320px', 
                overflowY: 'auto', 
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              {filteredEvents.length > 0 ? filteredEvents.map((e) => (
                <div
                  key={e.event_id}
                  onClick={() => setSelectedEventId(e.event_id)}
                  style={{
                    background: selectedEventId === e.event_id ? '#1E3A5F' : '#1E293B',
                    border: `1px solid ${selectedEventId === e.event_id ? '#3B82F6' : '#334155'}`,
                    borderRadius: '14px',
                    padding: '14px',
                    cursor: 'pointer',
                    transition: 'all 180ms ease',
                  }}
                >
                  {/* Top row: incident type + priority badge */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#F1F5F9' }}>
                      {humanEventLabel(e.event_cause, e.event_type)}
                    </span>
                    <span style={{
                      fontSize: '9px', fontWeight: 800, padding: '2px 7px', borderRadius: '10px',
                      color: priorityColor(e.priority),
                      background: `${priorityColor(e.priority)}18`,
                      border: `1px solid ${priorityColor(e.priority)}40`,
                    }}>
                      {priorityLabel(e.priority)}
                    </span>
                  </div>

                  {/* Location */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#94A3B8', fontSize: '11px' }}>
                    <MapPin style={{ width: '11px', height: '11px', flexShrink: 0 }} />
                    <span>{e.zone}{e.corridor && e.corridor !== 'Non-corridor' ? ` · ${e.corridor}` : ''}</span>
                  </div>

                  {/* Road closed pill */}
                  {e.requires_road_closure && (
                    <div style={{
                      marginTop: '8px', background: '#7F1D1D', color: '#FCA5A5',
                      borderRadius: '6px', padding: '3px 8px', fontSize: '9px', fontWeight: 700,
                      display: 'inline-block',
                    }}>
                      ⛔ Road Closed
                    </div>
                  )}
                </div>
              )) : (
                /* Empty state with illustration, headline, description, primary button */
                <div style={{
                  textAlign: 'center', padding: '24px 16px', border: '1.5px dashed #334155',
                  borderRadius: '16px', background: '#1E293B',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#1E3A5F', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Shield style={{ width: '18px', height: '18px', color: '#3B82F6' }} />
                    </div>
                  </div>
                  <h4 style={{ fontSize: '12px', fontWeight: 800, color: '#F1F5F9' }}>No Incidents Found</h4>
                  <p style={{ fontSize: '10px', color: '#94A3B8', marginTop: '4px', lineHeight: 1.4 }}>
                    All traffic routes are clear or match active filters.
                  </p>
                  <button
                    onClick={() => { setPriorityFilter('all'); setSearchQuery(''); }}
                    className="premium-btn premium-btn-primary py-1.5 px-4 text-[10px] font-bold mt-4 shadow-sm"
                    style={{ background: '#3B82F6', height: '32px' }}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Operational summary below the capped queue list */}
            <div style={{ padding: '16px', borderTop: '1px solid #1E293B', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <Activity style={{ width: '14px', height: '14px', color: '#22C55E' }} />
                <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Patrol Status
                </span>
              </div>
              <div style={{ background: '#1E293B', border: '1px solid #334155', borderRadius: '12px', padding: '10px 12px', fontSize: '11px', color: '#94A3B8' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span>Patrol Units:</span>
                  <span style={{ color: '#F1F5F9', fontWeight: 700 }}>12 Active</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span>Dispatch Channels:</span>
                  <span style={{ color: '#F1F5F9', fontWeight: 700 }}>Live Secured</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>HQ Link:</span>
                  <span style={{ color: '#22C55E', fontWeight: 700 }}>Connected</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── CENTER: Map ────────────────────────────────────────── */}
          <div style={{ height: '100%', position: 'relative', borderRight: '1px solid #1E293B' }}>
            <CityMap
              selectedEventId={selectedEventId}
              onZoneClick={(name) => {
                setSearchQuery(name);
                triggerToast(`Showing incidents in ${name}`);
              }}
              activeSimulations={[]}
              role="police"
              theme="dark"
            />
          </div>

          {/* ── RIGHT PANEL: AI Suggestions + Actions ─────────────── */}
          <div style={{ background: '#0F172A', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

            <div style={{ padding: '20px', borderBottom: '1px solid #1E293B' }}>
              <h3 style={{ fontWeight: 800, fontSize: '13px', color: '#3B82F6', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                AI Response Guide
              </h3>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              {selectedEvent ? (
                <div>
                  {/* Incident summary card */}
                  <div style={{
                    background: '#1E293B', border: '1px solid #334155', borderRadius: '16px',
                    padding: '16px', marginBottom: '16px',
                  }}>
                    <span style={{ fontSize: '10px', color: '#3B82F6', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Current Incident
                    </span>
                    <h4 style={{ fontWeight: 700, color: '#F1F5F9', marginTop: '6px', fontSize: '14px' }}>
                      {humanEventLabel(selectedEvent.event_cause, selectedEvent.event_type)}
                    </h4>
                    <div style={{ color: '#94A3B8', fontSize: '12px', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin style={{ width: '11px', height: '11px' }} />
                      {selectedEvent.zone}
                      {selectedEvent.corridor && selectedEvent.corridor !== 'Non-corridor' ? ` · ${selectedEvent.corridor}` : ''}
                    </div>
                    {selectedEvent.requires_road_closure && (
                      <div style={{ marginTop: '8px', color: '#FCA5A5', fontSize: '11px', fontWeight: 600 }}>
                        ⛔ This road is currently closed
                      </div>
                    )}
                  </div>

                  {/* AI recommendation — plain English, max 2 sentences */}
                  <div style={{
                    background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)',
                    borderRadius: '16px', padding: '16px', marginBottom: '20px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#60A5FA', fontWeight: 800, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                      <Sparkles style={{ width: '13px', height: '13px' }} />
                      AI Recommendation
                    </div>
                    <p style={{ color: '#CBD5E1', fontSize: '13px', lineHeight: '1.6', fontWeight: 500 }}>
                      {getAISuggestion(selectedEvent)}
                    </p>
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {[
                      { label: 'Dispatch Team', primary: true },
                      { label: 'Close Road', primary: false },
                      { label: 'Reopen Road', primary: false },
                      { label: 'Broadcast Alert', primary: false },
                    ].map(({ label, primary }) => (
                      <button
                        key={label}
                        onClick={() => handleAction(label)}
                        style={{
                          padding: '11px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 700,
                          cursor: 'pointer', border: primary ? 'none' : '1px solid #334155',
                          background: primary ? '#2563EB' : '#1E293B',
                          color: primary ? '#fff' : '#94A3B8',
                          transition: 'all 160ms ease',
                          fontFamily: 'Inter, sans-serif',
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#475569', fontSize: '13px' }}>
                  Select an incident card to see AI guidance
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ── BOTTOM: Exactly 4 stats ───────────────────────────────── */}
        <footer style={{
          height: '88px', background: '#1E293B', borderTop: '1px solid #334155',
          display: 'flex', alignItems: 'center', padding: '0 32px',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0', width: '100%', maxWidth: '900px', margin: '0 auto' }}>
            {[
              { Icon: AlertCircle, color: '#3B82F6', label: 'Active Incidents', value: `${activeIncidents.length}`, },
              { Icon: Clock,        color: '#22C55E', label: 'Avg Response Time', value: '12 mins', },
              { Icon: Activity,     color: '#F59E0B', label: 'Congestion Level', value: '35%', },
              { Icon: Siren,        color: '#EF4444', label: 'Units Deployed', value: `${Math.min(highPriorityCount, 8)} Active`, },
            ].map(({ Icon, color, label, value }, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                paddingLeft: i > 0 ? '24px' : '0',
                borderLeft: i > 0 ? '1px solid #334155' : 'none',
              }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon style={{ width: '18px', height: '18px', color }} />
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#F1F5F9', lineHeight: '1.2' }}>{value}</div>
                </div>
              </div>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
}
