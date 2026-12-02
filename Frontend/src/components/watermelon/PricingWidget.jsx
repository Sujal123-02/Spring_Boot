import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Info } from 'lucide-react';

/**
 * Watermelon UI - Pricing Widget
 * Animated financial breakdown with smooth spring transitions and responsive value updates.
 * Source: https://ui.watermelon.sh/animated-components/pricing-widget
 */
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
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4 shadow-xs select-none">
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
        <h4 className="font-bold text-sm text-[#0F172A]">Price Breakdown</h4>
        <span className="text-[11px] font-semibold text-[#10B981] bg-[#ECF6F0] px-2.5 py-0.5 rounded-full border border-[#CBE3D5]">
          Best Rate Guaranteed
        </span>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="flex justify-between items-center text-[#666257]">
          <span className="flex items-center gap-1.5">
            {guestCount}x Experience Pass
            <span className="text-[10px] text-[#64748B]">(₹{unitPrice} ea)</span>
          </span>
          <AnimatePresence mode="wait">
            <motion.span
              key={subtotal}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className="font-mono font-medium text-[#0F172A]"
            >
              ₹{subtotal}.00
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex justify-between items-center text-[#666257]">
          <span className="flex items-center gap-1">
            Platform & Host Protection
            <Info className="w-3 h-3 text-[#64748B]" />
          </span>
          <span className="font-mono text-[#0F172A]">₹{platformFee}.00</span>
        </div>

        <div className="flex justify-between items-center text-[#666257]">
          <span>GST (18%)</span>
          <AnimatePresence mode="wait">
            <motion.span
              key={gst}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className="font-mono text-[#0F172A]"
            >
              ₹{gst}.00
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex justify-between items-baseline font-bold text-base text-[#0F172A] pt-3 border-t border-[#E2E8F0]">
          <div>
            <span>Total Payable</span>
            <span className="block text-[10px] font-normal text-[#64748B]">All taxes & fees included</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.span
              key={total}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
              className="font-mono text-lg font-extrabold text-[#06B6D4]"
            >
              ₹{total}.00
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <div className="pt-2 text-[11px] text-[#64748B] space-y-1.5 border-t border-[#F1F5F9]">
        <div className="flex items-center gap-1.5 text-[#10B981] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>100% Refundable up to 24h before activity</span>
        </div>
        <p className="text-[10px] leading-relaxed text-[#64748B]">
          Secure 256-bit SSL encrypted checkout. Spot is instantly reserved upon payment.
        </p>
      </div>
    </div>
  );
};

export default PricingWidget;
