import React, { useState } from 'react';
import { 
  ArrowLeft, PlusCircle, Calendar, Clock, Users, CheckCircle2, 
  AlertTriangle, ShieldCheck, Sparkles, MapPin, Star 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { EXPERIENCES } from '../data/mockData';
import { ContinuousTabs } from '../components/watermelon/ContinuousTabs';
import { ShimmerButton } from '../components/watermelon/ShimmerButton';
import { StatusPicker } from '../components/watermelon/StatusPicker';
import { LabeledProgressIndicator } from '../components/watermelon/LabeledProgressIndicator';

export const ManageSessionsPage = ({ onBack, onViewChange, selectedExperience, onNavigateToExperience }) => {
  const [currentExp, setCurrentExp] = useState(selectedExperience || EXPERIENCES[0]);
  const [sessions, setSessions] = useState(currentExp.sessions || []);
  const [sessionFilter, setSessionFilter] = useState('all');

  const hostNavTabs = [
    { id: 'dashboard', label: 'Command Center' },
    { id: 'create-experience', label: 'Create Experience' },
    { id: 'manage-sessions', label: 'Manage Sessions' }
  ];

  const [date, setDate] = useState('Saturday, 06 Dec 2026');
  const [startTime, setStartTime] = useState('06:30 AM');
  const [endTime, setEndTime] = useState('10:00 AM');
  const [regDeadline, setRegDeadline] = useState('Friday, 05 Dec 2026, 08:00 PM');
  const [minAttendees, setMinAttendees] = useState(4);
  const [maxAttendees, setMaxAttendees] = useState(12);
  const [waitlistEnabled, setWaitlistEnabled] = useState(true);
  const [formError, setFormError] = useState('');

  const handleAddSession = (e) => {
    e.preventDefault();
    setFormError('');

    if (!date.trim() || !startTime.trim() || !endTime.trim() || !regDeadline.trim()) {
      setFormError('Please fill in session date, start/end times, and registration cutoff.');
      return;
    }
    if (minAttendees < 1 || maxAttendees < 1) {
      setFormError('Minimum and maximum attendees must be at least 1.');
      return;
    }
    if (minAttendees > maxAttendees) {
      setFormError('Minimum attendees cannot be greater than maximum capacity.');
      return;
    }

    const newSession = {
      id: `sess-${Date.now()}`,
      date,
      startTime,
      endTime,
      availableSpots: maxAttendees,
      totalCapacity: maxAttendees,
      registeredCount: 0,
      status: 'OPEN',
      waitlistEnabled
    };
    setSessions([newSession, ...sessions]);
  };

  const toggleSessionStatus = (id) => {
    setSessions(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, status: s.status === 'OPEN' ? 'CLOSED' : 'OPEN' };
      }
      return s;
    }));
  };

  const inputClass = "w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] focus:border-[#06B6D4] focus:ring-1 focus:ring-[#06B6D4] focus:outline-none text-xs text-[#0F172A] font-medium transition-all duration-150";
  const labelClass = "block text-[11px] font-bold uppercase tracking-wider text-[#475569] mb-1";

  const filteredSessions = sessions.filter((s) => {
    if (sessionFilter === 'open') return s.status === 'OPEN';
    if (sessionFilter === 'closed') return s.status === 'CLOSED' || s.status === 'SOLD_OUT';
    return true;
  });

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-10 py-6 space-y-6">
      {/* Host Sub-Navigation */}
      {onViewChange && (
        <div className="flex justify-start pb-2">
          <ContinuousTabs
            tabs={hostNavTabs}
            activeId="manage-sessions"
            onChange={(id) => onViewChange(id)}
            layoutId="host-workspace-tabs"
          />
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Host Operations • Session Scheduling
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[10px] font-semibold text-[#0F172A] shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#24543C]"></span>
              Active
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight mt-1">
            Manage Sessions
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Bookings require an active session slot. Create recurring weekend time slots for attendees.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="text-[10px] uppercase font-bold text-[#64748B] block">Managing Experience</span>
          <span className="text-sm font-bold text-[#0F172A]">{currentExp.title}</span>
        </div>
      </div>

      {/* SPLIT LAYOUT: LEFT SIDE WEEKEND PROMO / RIGHT SIDE FORM & SESSIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        
        {/* ============================================================== */}
        {/* LEFT COLUMN (5 cols): WEEKEND PHOTO & ADVERTISEMENT SHOWCASE   */}
        {/* ============================================================== */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
            {/* Editorial Photo */}
            <div className="relative aspect-[16/10] overflow-hidden bg-[#F8FAFC]">
              <img
                src={currentExp.images?.[0] || 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=1200&q=80'}
                alt="Weekend Experience Gathering"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
              
              {/* Badges on image */}
              <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[10px] font-bold text-[#06B6D4] uppercase tracking-wider shadow-xs">
                  Weekend Experiences
                </span>
                <span className="px-2 py-0.5 rounded-full bg-black/60 text-[10px] font-medium text-white shadow-xs">
                  Pune & Mumbai
                </span>
              </div>

              {/* Title overlay */}
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <span className="text-[10px] uppercase font-bold text-[#F8FAFC]/80 tracking-wider block">
                  Featured Weekend Gathering
                </span>
                <h3 className="text-sm sm:text-base font-bold leading-snug drop-shadow-xs line-clamp-2">
                  {currentExp.title}
                </h3>
              </div>
            </div>

            {/* Advertisement Body */}
            <div className="p-5 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-1">
                  The Antidote to Passive Screen Time
                </h4>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Weekend pairs passionate local organizers with intimate cohorts of 8 to 12 people for authentic offline hobbies and social circles.
                </p>
              </div>

              {/* Value Pillars */}
              <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] text-xs">
                <div className="flex items-start gap-2 text-[#475569]">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span><strong>Strictly Capped Cohorts:</strong> 8–12 seats for authentic connection.</span>
                </div>
                <div className="flex items-start gap-2 text-[#475569]">
                  <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span><strong>100% Vetted Guides:</strong> Verified local safety protocols.</span>
                </div>
                <div className="flex items-start gap-2 text-[#475569]">
                  <Sparkles className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
                  <span><strong>Zero-Awkwardness Rituals:</strong> Guided community socials.</span>
                </div>
              </div>

              {/* Host & Location */}
              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <img
                    src={currentExp.host?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                    alt="Host"
                    className="w-6 h-6 rounded-full object-cover border border-[#E2E8F0]"
                  />
                  <span className="font-semibold text-[#0F172A]">{currentExp.host?.name || 'Verified Host'}</span>
                </div>
                <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#A8A29E]" /> {currentExp.location?.city || 'Pune'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT COLUMN (7 cols): SCHEDULE FORM & ACTIVE SESSIONS LIST     */}
        {/* ============================================================== */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* FORM: SCHEDULE NEW SESSION */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
              <h2 className="text-sm font-bold text-[#0F172A]">Schedule New Session</h2>
              <span className="text-[11px] font-medium text-[#64748B]">Open Slots</span>
            </div>

            <form onSubmit={handleAddSession} className="space-y-3.5 text-xs">
              <div>
                <label className={labelClass}>Session Date *</label>
                <input
                  type="text"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>Start Time *</label>
                  <input
                    type="text"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>End Time *</label>
                  <input
                    type="text"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Registration Cutoff *</label>
                <input
                  type="text"
                  required
                  value={regDeadline}
                  onChange={(e) => setRegDeadline(e.target.value)}
                  className={inputClass}
                />
                <span className="text-[10px] text-[#64748B] mt-0.5 block">
                  Must be before session start
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>Min Attendees</label>
                  <input
                    type="number"
                    min="1"
                    value={minAttendees}
                    onChange={(e) => setMinAttendees(parseInt(e.target.value) || 1)}
                    className={`${inputClass} font-bold`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Capacity (Max)</label>
                  <input
                    type="number"
                    min="1"
                    value={maxAttendees}
                    onChange={(e) => setMaxAttendees(parseInt(e.target.value) || 1)}
                    className={`${inputClass} font-bold`}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={waitlistEnabled}
                  onChange={(e) => setWaitlistEnabled(e.target.checked)}
                  className="rounded border-[#CCC8BD] text-[#06B6D4] focus:ring-[#06B6D4]"
                />
                <span className="font-medium">Enable Waitlist when cohort fills up</span>
              </label>

              {formError && (
                <div className="p-2.5 rounded-lg bg-[#FFF7ED] border border-[#FDBA74] text-[11px] font-semibold text-[#EA580C] flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <ShimmerButton
                type="submit"
                variant="primary"
                size="md"
                className="w-full mt-2"
                icon={PlusCircle}
              >
                Add Session Slot
              </ShimmerButton>
            </form>
          </div>

          {/* SESSIONS LIST */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  Current Scheduled Sessions ({sessions.length})
                </h2>
                <span className="text-xs text-[#64748B]">Real-time capacity tracking</span>
              </div>

              <ContinuousTabs
                tabs={[
                  { id: 'all', label: 'All Slots' },
                  { id: 'open', label: 'Open' },
                  { id: 'closed', label: 'Closed' }
                ]}
                activeId={sessionFilter}
                onChange={setSessionFilter}
                layoutId="sessions-filter-pill"
              />
            </div>

            <AnimatePresence>
              {filteredSessions.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center space-y-2"
                >
                  <Calendar className="w-8 h-8 text-[#CCC8BD] mx-auto" />
                  <p className="text-sm font-semibold text-[#64748B]">No sessions match this filter</p>
                  <p className="text-xs text-[#CCC8BD]">Use the form above to add a new session slot.</p>
                </motion.div>
              ) : (
                <div className="space-y-3.5">
                  {filteredSessions.map((sess) => {
                    return (
                      <motion.div
                        key={sess.id}
                        layout
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs space-y-3 hover:border-[#CCC8BD] transition-colors duration-150"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#0F172A]">{sess.date}</span>
                            <span className="text-[#64748B]">({sess.startTime} – {sess.endTime})</span>
                          </div>

                          <StatusPicker
                            status={sess.status === 'CLOSED' ? 'CANCELLED' : sess.status === 'SOLD_OUT' ? 'SOLD_OUT' : 'AVAILABLE'}
                            onChange={(newStatus) => {
                              const mappedStatus = newStatus === 'CANCELLED' ? 'CLOSED' : newStatus === 'SOLD_OUT' ? 'SOLD_OUT' : 'OPEN';
                              setSessions((prev) =>
                                prev.map((s) => (s.id === sess.id ? { ...s, status: mappedStatus } : s))
                              );
                            }}
                          />
                        </div>

                        <div className="pt-2">
                          <LabeledProgressIndicator
                            percent={Math.round((sess.registeredCount / sess.totalCapacity) * 100)}
                            label="Cohort Seat Capacity"
                            valueLabel={`${sess.registeredCount} of ${sess.totalCapacity} seats (${sess.availableSpots} available)`}
                            color={sess.registeredCount >= sess.totalCapacity ? '#C53030' : '#06B6D4'}
                          />
                        </div>

                        <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                          <span className="text-[11px] text-[#64748B]">
                            Waitlist: {sess.waitlistEnabled ? 'Active (Auto-promote)' : 'Disabled'}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleSessionStatus(sess.id)}
                          >
                            {sess.status === 'OPEN' ? 'Close Bookings' : 'Reopen Session'}
                          </Button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </AnimatePresence>
          </div>

        </div>

      </div>
    </div>
  );
};
