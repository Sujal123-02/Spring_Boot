import React, { useState } from 'react';
import { QrCode, Lock, CheckCircle2, Clock, Users, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { QrScannerModal } from '../components/QrScannerModal';
import { checkInApi } from '../server';

export const StaffCheckInPage = ({ shareToken }) => {
  const [pin, setPin] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [sessionData, setSessionData] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadWithPin = async (enteredPin) => {
    const data = await checkInApi.verifyShareLink(shareToken, enteredPin);
    setSessionData(data);
    return data;
  };

  const handleVerifyPin = async (e) => {
    e.preventDefault();
    if (!shareToken) {
      setError('Missing check-in link token.');
      return;
    }
    if (pin.trim().length !== 6) {
      setError('Enter the 6-digit staff PIN.');
      return;
    }
    setVerifying(true);
    setError('');
    try {
      await loadWithPin(pin.trim());
    } catch (err) {
      setError(err?.message || 'Invalid or expired check-in link.');
    } finally {
      setVerifying(false);
    }
  };

  const handleStaffScan = async (payload) => {
    const res = await checkInApi.scanWithShareLink(shareToken, {
      pin: pin.trim(),
      ...payload
    });
    if (res?.outcome === 'VALID_MATCH') {
      await loadWithPin(pin.trim()).catch(() => {});
    }
    return res;
  };

  const guests = sessionData?.guests || [];
  const checkedCount = guests.filter((g) => g.checkedIn).length;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1816] pb-24">
      <header className="border-b border-[#1A1816]/10 bg-white px-5 sm:px-8 h-16 flex items-center justify-between">
        <BrandLogo variant="default" size="nav" showSubtitle={false} />
        <span className="px-3 py-1 rounded-full bg-[#F7E7C8] text-[11px] font-extrabold uppercase tracking-wider text-[#1A1816]">
          Co-Host Check-In
        </span>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {!sessionData ? (
          <form
            onSubmit={handleVerifyPin}
            className="bg-white border border-[#1A1816]/10 rounded-[28px] p-6 sm:p-8 max-w-md mx-auto space-y-5 shadow-sm"
          >
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00A8C6]">
                <Lock className="w-3.5 h-3.5" />
                <span>Session-Scoped Access</span>
              </div>
              <h1 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                Enter Staff Check-In PIN
              </h1>
              <p className="text-xs text-[#5C564E] leading-relaxed">
                This temporary pass unlocks the QR scanner and guest list only for this cohort.
              </p>
            </div>

            <div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-[#FAF9F6] border border-[#1A1816]/15 focus:border-[#1A1816] rounded-2xl px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.35em] focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={verifying || pin.length !== 6}
              className="w-full py-3 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {verifying ? 'Verifying...' : 'Open Check-In & Guest List'}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="bg-white border border-[#1A1816]/10 rounded-[28px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A8C6]">
                  Live Check-In
                </span>
                <h1 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
                  {sessionData.experienceTitle || 'Weekend Cohort'}
                </h1>
                <p className="text-xs text-[#5C564E]">{sessionData.sessionLabel}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-2 rounded-2xl bg-[#FAF9F6] border border-[#1A1816]/10 text-xs font-extrabold">
                  Checked In: <span className="text-[#007B91]">{checkedCount} of {guests.length}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="hidden md:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#F7E7C8]" />
                  <span>Scan QR Pass</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#1A1816]/10 rounded-[28px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#1A1816] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#00A8C6]" />
                  <span>Guest List ({guests.length})</span>
                </h2>
              </div>

              {guests.length > 0 ? (
                <div className="divide-y divide-[#EFECE6]">
                  {guests.map((g) => (
                    <div key={g.bookingId} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#1A1816]">{g.guestName}</p>
                        <p className="text-[11px] text-[#5C564E]">
                          {g.bookingStatus} {g.seatNumber ? `· ${g.seatNumber}` : ''}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold ${
                          g.checkedIn
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#FAF9F6] text-[#5C564E]'
                        }`}
                      >
                        {g.checkedIn ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Checked In</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Expected</span>
                          </>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5C564E] py-4 text-center">
                  No bookings for this session yet.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Scan Button */}
      {sessionData && (
        <div className="md:hidden fixed bottom-4 inset-x-4 z-40">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="w-full py-3.5 rounded-full bg-[#1A1816] text-white text-sm font-bold shadow-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#F7E7C8]" />
            <span>Scan QR Pass</span>
          </button>
        </div>
      )}

      <QrScannerModal
        open={scannerOpen}
        activeSession={{
          id: sessionData?.sessionId,
          title: sessionData?.experienceTitle,
          time: sessionData?.sessionLabel
        }}
        onClose={() => setScannerOpen(false)}
        onScanCode={handleStaffScan}
        onSwitchSessionAndCheckIn={async () => {
          throw new Error('Staff links are scoped to this single session only.');
        }}
      />
    </div>
  );
};
