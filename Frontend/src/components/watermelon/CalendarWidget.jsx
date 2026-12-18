import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';

export const CalendarWidget = ({
  sessions = [],
  selectedSessionId,
  onSelectSession,
}) => {
  const scrollRef = useRef(null);

  if (!sessions || sessions.length === 0) return null;

  return (
    <div className="space-y-2.5 select-none">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
          <CalendarIcon className="w-3.5 h-3.5 text-[#1A1816]" />
          Choose Date &amp; Session
        </span>
        <span className="text-[11px] text-[#5C564E] font-medium">Local Time</span>
      </div>

      <div
        ref={scrollRef}
        className="flex items-stretch gap-2.5 overflow-x-auto pb-1 pt-1 no-scrollbar scroll-smooth"
      >
        {sessions.map((sess) => {
          const isSelected = selectedSessionId === sess.id;
          const isSoldOut = sess.status === 'SOLD_OUT';

          return (
            <motion.div
              key={sess.id}
              whileTap={!isSoldOut ? { scale: 0.97 } : {}}
              onClick={() => !isSoldOut && onSelectSession?.(sess)}
              className={`
                relative flex-1 min-w-[132px] sm:min-w-[144px] p-3.5 rounded-[20px] text-left cursor-pointer transition-colors duration-150 flex flex-col justify-between
                ${isSoldOut
                  ? 'opacity-45 bg-[#EFECE6] cursor-not-allowed text-[#5C564E]'
                  : isSelected
                    ? 'bg-[#1A1816] text-white'
                    : 'bg-white text-[#1A1816] hover:bg-[#FAF9F6]'
                }
              `}
            >
              <div>
                <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                  <span className={isSelected ? 'text-white/75' : 'text-[#5C564E]'}>
                    {sess.date.split(',')[0]}
                  </span>
                  {isSoldOut ? (
                    <span className="text-[#C53030] font-bold">SOLD OUT</span>
                  ) : (
                    <span
                      className={`text-[10px] font-bold ${
                        isSelected ? 'text-[#F7E7C8]' : 'text-[#00A8C6]'
                      }`}
                    >
                      {sess.availableSpots <= 2 ? `${sess.availableSpots} left` : `${sess.availableSpots} open`}
                    </span>
                  )}
                </div>

                <div className="font-display font-extrabold text-xs sm:text-sm mt-1.5">
                  {sess.date.split(',')[1] || sess.date}
                </div>
              </div>

              <div
                className={`flex items-center gap-1.5 text-[11px] mt-2.5 pt-2 border-t ${
                  isSelected
                    ? 'border-white/15 text-white/90 font-semibold'
                    : 'border-[#EFECE6] text-[#5C564E]'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span className="font-medium">{sess.startTime}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default CalendarWidget;
