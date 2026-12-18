import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Info } from 'lucide-react';

export const PricingWidget = ({
  unitPrice = 799,
  guestCount = 1,
  platformFee = 49,
  gstRate = 0.18,
}) => {
  const subtotal = unitPrice * guestCount;
  const gst = Math.round(subtotal * gstRate);
  const total = subtotal + platformFee + gst;

  return (
    <div className="bg-[#F7E7C8] rounded-[32px] p-7 space-y-5 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/12">
        <h4 className="font-display font-extrabold text-base text-[#1A1816]">Price Breakdown</h4>
        <span className="text-[11px] font-bold text-[#1A1816] bg-white px-3 py-1 rounded-full">
          Zero-scalp rate
        </span>
      </div>

      <div className="bg-white rounded-[22px] p-5 space-y-3 text-xs">
        <div className="flex justify-between items-center text-[#5C564E]">
          <span className="flex items-center gap-1.5">
            {guestCount}× Experience Pass
            <span className="text-[10px] text-[#5C564E]/80">(₹{unitPrice} ea)</span>
          </span>
          <AnimatePresence mode="wait">
            <motion.span
              key={subtotal}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className="font-mono font-semibold text-[#1A1816]"
            >
              ₹{subtotal}.00
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex justify-between items-center text-[#5C564E]">
          <span className="flex items-center gap-1">
            Platform &amp; Safety Cover
            <Info className="w-3 h-3 text-[#5C564E]" />
          </span>
          <span className="font-mono font-semibold text-[#1A1816]">₹{platformFee}.00</span>
        </div>

        <div className="flex justify-between items-center text-[#5C564E]">
          <span>GST (18%)</span>
          <AnimatePresence mode="wait">
            <motion.span
              key={gst}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className="font-mono font-semibold text-[#1A1816]"
            >
              ₹{gst}.00
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex justify-between items-baseline font-bold text-base text-[#1A1816] pt-3 border-t border-[#EFECE6]">
          <div>
            <span>Total Payable</span>
            <span className="block text-[10px] font-normal text-[#5C564E]">All taxes &amp; fees included</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.span
              key={total}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
              className="font-mono text-lg font-extrabold text-[#1A1816]"
            >
              ₹{total}.00
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <div className="pt-1 text-[11px] text-[#5C564E] space-y-1">
        <div className="flex items-center gap-1.5 text-[#1A1816] font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-[#00A8C6] shrink-0" />
          <span>100% Refundable up to 24h before activity</span>
        </div>
        <p className="text-[10px] leading-relaxed text-[#5C564E]">
          Encrypted checkout. Your spot is instantly reserved upon confirmation.
        </p>
      </div>
    </div>
  );
};

export default PricingWidget;
