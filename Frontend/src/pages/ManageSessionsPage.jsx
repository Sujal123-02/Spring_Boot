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

  const inputClass = "w-full px-4 py-3.5 rounded-2xl bg-[#EFECE6]/70 border border-transparent focus:border-[#1A1816]/30 focus:bg-white focus:outline-none text-xs sm:text-sm text-[#1A1816] font-medium transition-all duration-150";
  const labelClass = "block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5";

  const filteredSessions = sessions.filter((s) => {
    if (sessionFilter === 'open') return s.status === 'OPEN';
    if (sessionFilter === 'closed') return s.status === 'CLOSED' || s.status === 'SOLD_OUT';
    return true;
  });

  return (
    <div className="w-full max-w-[1800px] mx-auto px-5 sm:px-8 lg:px-10 py-6 space-y-6">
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

      {/* Warm Sand Header Band */}
      <div className="rounded-[32px] bg-[#F7E7C8] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">
              Host Studio · Session Scheduling
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#1A1816]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00A8C6]" />
              Active
            </span>
          </div>
          <h1 className="font-hero-display text-2xl sm:text-4xl text-[#1A1816] mt-1.5">
            Manage Sessions<span className="text-[#00A8C6]">.</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#5C564E] mt-1">
            Bookings require an active session slot. Create recurring weekend time slots for attendees.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="text-[10px] uppercase font-bold text-[#5C564E] block">Managing Experience</span>
          <span className="font-display text-sm sm:text-base font-extrabold text-[#1A1816]">{currentExp.title}</span>
        </div>
      </div>

      {/* SPLIT LAYOUT: LEFT SIDE WEEKEND PROMO / RIGHT SIDE FORM & SESSIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN (5 cols): BORDERLESS SHOWCASE */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white rounded-[32px] overflow-hidden p-3 pb-0">
            <div className="relative aspect-[16/10] rounded-[24px] overflow-hidden bg-[#EFECE6]">
              <img
                src={currentExp.images?.[0] || '/media/exp-boardgames.jpg'}
                alt="Weekend Experience Gathering"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"></div>
              
              <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-[#1A1816] uppercase tracking-wider">
                  Weekend Cohorts
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1A1816]/75 text-[10px] font-medium text-white">
                  Pune &amp; Mumbai
                </span>
              </div>

              <div className="absolute bottom-3 left-3 right-3 text-white">
                <span className="text-[10px] uppercase font-bold text-white/80 tracking-wider block">
                  Featured Gathering
                </span>
                <h3 className="font-display text-sm sm:text-base font-extrabold leading-snug line-clamp-2">
                  {currentExp.title}
                </h3>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1816] mb-1">
                  The Antidote to Passive Screen Time
                </h4>
                <p className="text-xs text-[#5C564E] leading-relaxed">
                  Weekend pairs passionate local organizers with intimate cohorts of 8 to 14 people for authentic offline hobbies and social circles.
                </p>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#EFECE6] text-xs">
                <div className="flex items-start gap-2 text-[#5C564E]">
                  <CheckCircle2 className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                  <span><strong className="text-[#1A1816]">Strictly Capped Cohorts:</strong> 8–14 seats for authentic connection.</span>
                </div>
                <div className="flex items-start gap-2 text-[#5C564E]">
                  <ShieldCheck className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                  <span><strong className="text-[#1A1816]">Vetted Local Guides:</strong> Verified local safety protocols.</span>
                </div>
                <div className="flex items-start gap-2 text-[#5C564E]">
                  <Sparkles className="w-4 h-4 text-[#00A8C6] shrink-0 mt-0.5" />
                  <span><strong className="text-[#1A1816]">Zero-Awkwardness Rituals:</strong> Guided community socials.</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <img
                    src={currentExp.host?.avatar || '/media/host-community.jpg'}
                    alt="Host"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  <span className="font-semibold text-[#1A1816]">{currentExp.host?.name || 'Verified Host'}</span>
                </div>
                <span className="text-[11px] text-[#5C564E] flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#5C564E]" /> {currentExp.location?.city || 'Pune'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): SCHEDULE FORM & BORDERLESS SESSION STACK */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* FORM: SCHEDULE NEW SESSION */}
          <div className="bg-white rounded-[32px] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h2 className="font-display text-base font-extrabold text-[#1A1816]">Schedule New Session</h2>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C564E]">Open Slots</span>
            </div>

            <form onSubmit={handleAddSession} className="space-y-4 text-xs">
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
                variant="dark"
                size="md"
                className="w-full mt-2 rounded-full"
                icon={PlusCircle}
              >
                Add Session Slot
              </ShimmerButton>
            </form>
          </div>

          {/* SESSIONS LIST (Borderless Row-Card Stack) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#1A1816]">
                  Current Scheduled Sessions ({sessions.length})
                </h2>
                <span className="text-xs text-[#5C564E]">Live cohort capacity tracking</span>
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
                  className="bg-white rounded-[28px] p-10 text-center space-y-2"
                >
                  <Calendar className="w-8 h-8 text-[#5C564E]/50 mx-auto" />
                  <p className="text-sm font-semibold text-[#5C564E]">No sessions match this filter</p>
                  <p className="text-xs text-[#5C564E]/75">Use the form above to add a new session slot.</p>
                </motion.div>
              ) : (
                <div className="rounded-[28px] bg-[#EFECE6]/70 p-3 sm:p-4">
                  {filteredSessions.map((sess) => {
                    return (
                      <motion.div
                        key={sess.id}
                        layout
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="px-5 py-4 rounded-[20px] bg-white hover:bg-[#FAF9F6] mb-2.5 last:mb-0 space-y-3 transition-colors duration-150"
                      >
                        <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#1A1816]">{sess.date}</span>
                            <span className="text-[#5C564E]">({sess.startTime} – {sess.endTime})</span>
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

                        <div className="pt-1">
                          <LabeledProgressIndicator
                            percent={Math.round((sess.registeredCount / sess.totalCapacity) * 100)}
                            label="Cohort Seat Capacity"
                            valueLabel={`${sess.registeredCount} of ${sess.totalCapacity} seats (${sess.availableSpots} available)`}
                            color={sess.registeredCount >= sess.totalCapacity ? '#1A1816' : '#00A8C6'}
                          />
                        </div>

                        <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between text-xs">
                          <span className="text-[11px] text-[#5C564E]">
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
