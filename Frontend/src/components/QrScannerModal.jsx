import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  X,
  QrCode,
  Flashlight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Keyboard
} from 'lucide-react';

const playFeedbackTone = (type) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1174, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } else if (type === 'warn') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    }
  } catch {
    // Ignore Web Audio blocks
  }
};

const formatCheckedTime = (raw) => {
  if (!raw) return 'earlier';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

export const QrScannerModal = ({
  open,
  activeSession,
  onClose,
  onScanCode,
  onSwitchSessionAndCheckIn
}) => {
  const scannerRegionId = 'weekend-qr-reader';
  const scannerRef = useRef(null);
  const isRunningRef = useRef(false);
  const cooldownRef = useRef(0);
  const lastScannedCodeRef = useRef('');

  const [cameraError, setCameraError] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanningBusy, setScanningBusy] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const processScan = async (payload, rawTokenForRetry) => {
    setScanningBusy(true);
    try {
      const res = await onScanCode(payload);
      const outcome = res?.outcome || (res?.valid ? 'VALID_MATCH' : 'INVALID');
      const next = { ...res, outcome, rawCode: rawTokenForRetry };
      setScanResult(next);

      if (outcome === 'VALID_MATCH') {
        playFeedbackTone('success');
      } else if (outcome === 'DUPLICATE' || outcome === 'WRONG_SESSION') {
        playFeedbackTone('warn');
      } else {
        playFeedbackTone('error');
      }
    } catch (err) {
      playFeedbackTone('error');
      setScanResult({
        valid: false,
        outcome: 'INVALID',
        message: err?.message || 'Invalid or cancelled pass'
      });
    } finally {
      setScanningBusy(false);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    let mounted = true;
    setScanResult(null);
    setCameraError('');
    setManualCode('');
    setTorchOn(false);
    setTorchSupported(false);

    const html5QrCode = new Html5Qrcode(scannerRegionId);
    scannerRef.current = html5QrCode;
    isRunningRef.current = false;

    html5QrCode
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (!mounted) return;
          const now = Date.now();
          const clean = String(decodedText || '').trim();
          if (!clean) return;
          if (now < cooldownRef.current) return;
          if (clean === lastScannedCodeRef.current && now < cooldownRef.current + 1200) return;

          // Debounce 2 seconds so 10fps camera never double-fires
          cooldownRef.current = now + 2000;
          lastScannedCodeRef.current = clean;

          processScan({ qrToken: clean }, { qrToken: clean });
        },
        () => {}
      )
      .then(() => {
        if (!mounted) {
          try {
            Promise.resolve(html5QrCode.stop())
              .then(() => {
                try {
                  return html5QrCode.clear();
                } catch {
                  return undefined;
                }
              })
              .catch(() => {});
          } catch {
            // Ignore cleanup failure after unmount
          }
          return;
        }
        isRunningRef.current = true;
        try {
          const videoEl = document.querySelector(`#${scannerRegionId} video`);
          const stream = videoEl?.srcObject;
          const track = stream?.getVideoTracks?.()[0];
          const caps = track?.getCapabilities?.();
          if (caps?.torch) {
            setTorchSupported(true);
          }
        } catch {
          // Ignore torch capability lookup error
        }
      })
      .catch((err) => {
        isRunningRef.current = false;
        if (!mounted) return;
        setCameraError(
          err?.message?.includes('NotAllowedError')
            ? 'Camera permission denied. Use the booking ref / pass code box below.'
            : 'Camera unavailable on this connection (HTTPS required on mobile). Use manual pass code entry below.'
        );
      });

    return () => {
      mounted = false;
      const inst = scannerRef.current;
      const wasRunning = isRunningRef.current;
      scannerRef.current = null;
      isRunningRef.current = false;
      if (inst) {
        try {
          if (wasRunning) {
            Promise.resolve(inst.stop())
              .then(() => {
                try {
                  return inst.clear();
                } catch {
                  return undefined;
                }
              })
              .catch(() => {});
          } else {
            inst.clear();
          }
        } catch {
          // Prevent Html5Qrcode unmount throw when camera failed to start
        }
      }
    };
  }, [open, activeSession?.id]);

  const handleToggleTorch = async () => {
    try {
      const videoEl = document.querySelector(`#${scannerRegionId} video`);
      const track = videoEl?.srcObject?.getVideoTracks?.()[0];
      if (!track) return;
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      // Torch unsupported on this hardware
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const clean = manualCode.trim();
    if (!clean) return;
    await processScan({ passCode: clean }, { passCode: clean });
  };

  const handleSwitchAndCheckIn = async () => {
    if (!scanResult?.sessionId || !scanResult?.rawCode) return;
    setScanningBusy(true);
    try {
      const res = await onSwitchSessionAndCheckIn(scanResult.sessionId, scanResult.rawCode);
      setScanResult({ ...res, outcome: res?.outcome || 'VALID_MATCH' });
      playFeedbackTone('success');
    } catch (err) {
      playFeedbackTone('error');
      setScanResult({
        valid: false,
        outcome: 'INVALID',
        message: err?.message || 'Could not switch session and check in.'
      });
    } finally {
      setScanningBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-[#1A1816]/70 backdrop-blur-xs flex items-center justify-center sm:p-4">
      <div className="bg-[#FAF9F6] w-full h-full sm:h-auto sm:max-w-lg sm:rounded-[28px] border border-[#1A1816]/12 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-4 bg-[#1A1816] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#F7E7C8]">
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Pass Scanner</span>
            </div>
            <p className="text-xs sm:text-sm font-bold truncate mt-0.5">
              {activeSession?.title || activeSession?.experienceTitle || 'Active Cohort'}
              {activeSession?.time ? ` · ${activeSession.time}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {torchSupported && (
              <button
                type="button"
                onClick={handleToggleTorch}
                title="Toggle flashlight"
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  torchOn ? 'bg-[#F7E7C8] text-[#1A1816]' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Flashlight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Camera Viewfinder */}
          <div className="relative rounded-2xl overflow-hidden bg-[#1A1816] min-h-[260px] flex items-center justify-center">
            <div id={scannerRegionId} className="w-full" />
            {torchSupported && !cameraError && (
              <button
                type="button"
                onClick={handleToggleTorch}
                title="Toggle flashlight"
                className={`absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold shadow-md transition-colors cursor-pointer ${
                  torchOn ? 'bg-[#F7E7C8] text-[#1A1816]' : 'bg-[#1A1816]/80 text-white hover:bg-[#1A1816]'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" />
                <span>{torchOn ? 'Torch On' : 'Flash'}</span>
              </button>
            )}
            {cameraError && (
              <div className="absolute inset-0 bg-[#1A1816] text-white/85 p-6 flex flex-col items-center justify-center text-center gap-2">
                <QrCode className="w-8 h-8 text-[#F7E7C8]" />
                <p className="text-xs leading-relaxed max-w-xs">{cameraError}</p>
              </div>
            )}
          </div>

          {/* 4-Outcome Color-Coded Result Banner */}
          {scanResult && (
            <div
              className={`rounded-2xl p-4 border space-y-2.5 ${
                scanResult.outcome === 'VALID_MATCH'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : scanResult.outcome === 'DUPLICATE'
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : scanResult.outcome === 'WRONG_SESSION'
                      ? 'bg-orange-50 border-orange-300 text-orange-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {scanResult.outcome === 'VALID_MATCH' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : scanResult.outcome === 'DUPLICATE' || scanResult.outcome === 'WRONG_SESSION' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}

                <div className="flex-1 min-w-0 text-xs sm:text-sm font-bold leading-snug">
                  {scanResult.outcome === 'VALID_MATCH' && (
                    <span>
                      Checked in — {scanResult.guestName || 'Guest'} (1 pass)
                    </span>
                  )}
                  {scanResult.outcome === 'DUPLICATE' && (
                    <span>
                      Already checked in at {formatCheckedTime(scanResult.checkedInAt)}
                      {scanResult.guestName ? ` (${scanResult.guestName})` : ''}
                    </span>
                  )}
                  {scanResult.outcome === 'WRONG_SESSION' && (
                    <span>
                      This pass is for{' '}
                      <strong>{scanResult.experienceTitle || 'another session'}</strong>
                      {scanResult.sessionStartTime
                        ? ` (${formatCheckedTime(scanResult.sessionStartTime)})`
                        : ''}
                      , not {activeSession?.title || 'this cohort'}.
                    </span>
                  )}
                  {scanResult.outcome === 'INVALID' && (
                    <span>{scanResult.message || 'Invalid or cancelled pass'}</span>
                  )}
                </div>
              </div>

              {scanResult.outcome === 'WRONG_SESSION' && (
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setScanResult(null)}
                    className="px-3.5 py-1.5 rounded-full border border-orange-300 text-xs font-bold text-orange-900 cursor-pointer"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    disabled={scanningBusy}
                    onClick={handleSwitchAndCheckIn}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#1A1816] text-white text-xs font-bold cursor-pointer"
                  >
                    <span>Switch &amp; Check In</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F7E7C8]" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Manual Booking Ref / Pass Code Fallback */}
          <form onSubmit={handleManualSubmit} className="bg-white border border-[#1A1816]/10 rounded-2xl p-4 space-y-2.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-[#00A8C6]" />
              <span>Manual Booking Ref / Pass Code</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="WKD-XXXXXX"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                className="flex-1 bg-[#FAF9F6] border border-[#1A1816]/15 focus:border-[#1A1816] rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-[#1A1816] focus:outline-none"
              />
              <button
                type="submit"
                disabled={scanningBusy || !manualCode.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#1A1816] hover:bg-[#2C2825] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {scanningBusy ? 'Checking...' : 'Check In'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
