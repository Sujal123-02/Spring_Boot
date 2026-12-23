import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft, Calendar, Check, CheckCircle2, Clock, Copy, Download,
  MapPin, Printer, QrCode, ShieldCheck, Sparkles, Ticket, User, Users
} from 'lucide-react';
import { ticketApi } from '../server';

export const DigitalPassPage = ({ pass, onBack, showToast }) => {
  const [ticket, setTicket] = useState(null);
  const [qrFailed, setQrFailed] = useState(false);
  const [fallbackQrDataUrl, setFallbackQrDataUrl] = useState('');
  const [calendarSaved, setCalendarSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const bookingId = pass?.bookingId;
  const displayCode = ticket?.passCode || pass?.code || 'CONFIRMED';
  const qrUrl = bookingId ? ticketApi.getQrUrl(bookingId) : null;
  const qrPayload = ticket?.qrToken || ticket?.passCode || pass?.code || bookingId || 'WEEKEND-PASS';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      showToast?.(`Copied pass code ${displayCode}`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast?.('Could not copy pass code.');
    }
  };

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, { width: 320, margin: 1 })
      .then((url) => {
        if (active) setFallbackQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrPayload]);

  useEffect(() => {
    if (!bookingId) return;
    let active = true;
    ticketApi
      .getByBookingId(bookingId)
      .then((data) => {
        if (active && data) setTicket(data);
      })
      .catch(() => {
        // Keep pass fallback data if BookingService is offline
      });
    return () => {
      active = false;
    };
  }, [bookingId]);

  const ticketStatus = ticket?.ticketStatus || 'VALID';
  const paymentStatus = pass?.totalPaid ? 'PAID' : 'CONFIRMED';

  const handleDownloadQr = async () => {
    try {
      let downloadHref = fallbackQrDataUrl;
      if (qrUrl && !qrFailed) {
        const response = await fetch(qrUrl);
        if (response.ok) {
          const blob = await response.blob();
          downloadHref = URL.createObjectURL(blob);
        }
      }
      if (!downloadHref) {
        showToast?.('QR image is still preparing.');
        return;
      }
      const a = document.createElement('a');
      a.href = downloadHref;
      a.download = `weekend-pass-${bookingId || pass?.code || 'ticket'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (downloadHref.startsWith('blob:')) {
        URL.revokeObjectURL(downloadHref);
      }
      showToast?.('Digital pass QR downloaded.');
    } catch {
      showToast?.('Could not download QR image right now.');
    }
  };

  const handleAddToCalendar = () => {
    const title = pass?.experienceTitle || 'Weekend Experience';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Weekend//Digital Pass//EN',
      'BEGIN:VEVENT',
      `SUMMARY:${title} (${pass?.code || 'Weekend Pass'})`,
      `LOCATION:${pass?.venue || 'Pune & Mumbai'}`,
      `DESCRIPTION:Booking ID: ${bookingId || pass?.code || 'CONFIRMED'}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weekend-pass-${(pass?.code || 'ticket').toLowerCase()}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCalendarSaved(true);
    showToast?.('Calendar event downloaded.');
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Passes</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFECE6] text-[11px] font-bold text-[#1A1816]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0891B2]" />
            <span>Confirmed Digital Pass</span>
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#EFECE6] border border-[#E5DDD0] text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#5C564E]" />
            <span>Print Pass</span>
          </button>
        </div>
      </div>

      {/* Balanced Full-Width 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left (8 cols): Main Digital Entry Ticket */}
        <div className="lg:col-span-8 bg-white rounded-[32px] overflow-hidden shadow-[0_20px_50px_-16px_rgba(26,24,22,0.12)] border border-[#1A1816]/10 flex flex-col">
          {/* Cover Header */}
          <div className="relative h-56 sm:h-72 bg-[#1A1816]">
            <img
              src={pass?.coverImage || '/media/exp-boardgames.jpg'}
              alt={pass?.experienceTitle || 'Weekend Experience'}
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1816]/90 via-[#1A1816]/35 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[#1A1816] text-[11px] font-extrabold uppercase tracking-wider">
                    ADMIT {pass?.guestCount || 1}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                    ticketStatus === 'VALID'
                      ? 'bg-[#0891B2] text-white'
                      : ticketStatus === 'USED'
                        ? 'bg-[#10B981] text-white'
                        : 'bg-[#EF4444] text-white'
                  }`}>
                    Ticket: {ticketStatus}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/90 text-[#1A1816] text-[11px] font-bold">
                    Payment: {paymentStatus}
                  </span>
                </div>
                <h1 className="font-hero-display text-2xl sm:text-4xl text-white leading-tight">
                  {pass?.experienceTitle || 'Weekend Experience'}
                </h1>
              </div>
            </div>
          </div>

          {/* Ticket Body + Large QR */}
          <div className="p-6 sm:p-8 flex-1 grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
            <div className="md:col-span-7 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DDD0] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#0891B2]" />
                    Participant
                  </span>
                  <p className="text-sm font-extrabold text-[#1A1816]">
                    {pass?.attendeeName || 'Weekend Guest'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DDD0] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-[#0891B2]" />
                    Pass Code
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-sm font-extrabold text-[#1A1816]">
                      {displayCode}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      aria-label="Copy pass code"
                      className="p-1 rounded-lg hover:bg-[#EFECE6] text-[#5C564E] hover:text-[#1A1816] transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#0891B2]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {bookingId && (
                    <p className="font-mono text-[10px] text-[#5C564E] break-all">
                      ID: {bookingId}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DDD0] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0891B2]" />
                    Date &amp; Time
                  </span>
                  <p className="text-xs font-bold text-[#1A1816] leading-relaxed">
                    {pass?.date || 'This Weekend'} · {pass?.time || 'Morning'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DDD0] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0891B2]" />
                    Venue
                  </span>
                  <p className="text-xs font-bold text-[#1A1816] leading-relaxed">
                    {pass?.venue || 'Local Venue'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-[#5C564E] bg-[#FAF9F6] border border-[#E5DDD0] rounded-2xl px-4 py-3">
                <ShieldCheck className="w-4 h-4 text-[#0891B2] shrink-0" />
                <span>Show this QR code or share your pass code <strong className="font-mono text-[#1A1816]">{displayCode}</strong> at arrival for instant check-in.</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#F7E7C8]" />
                  <span>Download Ticket</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#EFECE6] hover:bg-[#F7E7C8] text-[#1A1816] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Clock className="w-4 h-4 text-[#0891B2]" />
                  <span>{calendarSaved ? 'Calendar Added' : 'Add to Calendar'}</span>
                </button>
              </div>
            </div>

            {/* Large QR Box */}
            <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#F7E7C8] rounded-[28px] p-6 space-y-3 h-full">
              <div className="bg-white p-4 rounded-2xl shadow-sm">
                {qrUrl && !qrFailed ? (
                  <img
                    src={qrUrl}
                    alt="Digital Entry QR Code"
                    onError={() => setQrFailed(true)}
                    className="w-48 h-48 xl:w-56 xl:h-56 object-contain"
                  />
                ) : fallbackQrDataUrl ? (
                  <img
                    src={fallbackQrDataUrl}
                    alt="Digital Entry QR Code"
                    className="w-48 h-48 xl:w-56 xl:h-56 object-contain"
                  />
                ) : (
                  <div className="w-48 h-48 xl:w-56 xl:h-56 flex flex-col items-center justify-center text-center gap-2 text-[#5C564E]">
                    <QrCode className="w-24 h-24 text-[#1A1816]" />
                    <span className="font-mono text-xs font-bold text-[#1A1816]">
                      {displayCode}
                    </span>
                  </div>
                )}
              </div>
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#1A1816]">
                {displayCode}
              </span>
              <span className="text-[11px] font-medium text-[#5C564E] text-center">
                Scan at venue gate
              </span>
            </div>
          </div>
        </div>

        {/* Right (4 cols): Pass Summary & Arrival Checklist */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Booking Summary */}
          <div className="bg-white rounded-[28px] p-6 border border-[#1A1816]/10 shadow-[0_12px_32px_-16px_rgba(26,24,22,0.1)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFECE6]">
              <h2 className="font-display text-base font-extrabold text-[#1A1816]">
                Pass Summary
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#0891B2]/10 text-[#0891B2]">
                {paymentStatus}
              </span>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#5C564E] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0891B2]" />
                  Guests Admitted
                </span>
                <span className="font-bold text-[#1A1816]">{pass?.guestCount || 1}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#5C564E]">Ticket Status</span>
                <span className="font-bold text-[#1A1816]">{ticketStatus}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#5C564E]">Booking Status</span>
                <span className="font-bold text-[#1A1816]">{pass?.bookingStatus || 'CONFIRMED'}</span>
              </div>

              {pass?.totalPaid !== undefined && (
                <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between">
                  <span className="font-bold text-[#1A1816]">Total Paid</span>
                  <span className="font-display text-xl font-extrabold text-[#1A1816] tabular-nums">
                    ₹{pass.totalPaid}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Before You Go Checklist */}
          <div className="bg-[#F7E7C8] rounded-[28px] p-6 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1A1816] pb-3 border-b border-[#1A1816]/10">
                <Sparkles className="w-4 h-4 text-[#0891B2]" />
                <span>Before You Arrive</span>
              </div>

              <ul className="space-y-3.5 text-xs sm:text-sm text-[#1A1816]/85">
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#0891B2] shrink-0 mt-0.5" />
                  <span>Arrive <strong>10 minutes early</strong> so the host can welcome you before kickoff.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <QrCode className="w-4 h-4 text-[#0891B2] shrink-0 mt-0.5" />
                  <span>Keep this QR code or pass code <strong className="font-mono">{displayCode}</strong> ready on your phone.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0891B2] shrink-0 mt-0.5" />
                  <span>Each pass allows a <strong>single verified check-in</strong> to protect cohort capacity.</span>
                </li>
              </ul>
            </div>

            <div className="pt-4 mt-4 border-t border-[#1A1816]/10 text-[11px] text-[#5C564E] leading-relaxed">
              Need to cancel? Manage your pass from <strong>My Passes</strong> up to 24 hours before the session starts.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
