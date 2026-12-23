import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Landmark,
  FileCheck2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Upload,
  MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { organizerApi } from '../server';
import { isUuid } from '../lib/backendSync';

export const HostStatusPage = ({ onBack, onOpenStudio, onStartSignup, showToast }) => {
  const { user, fetchHostProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [host, setHost] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [reuploadingId, setReuploadingId] = useState(null);
  const [reuploadKey, setReuploadKey] = useState('');
  const [reuploadMockChecked, setReuploadMockChecked] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const hostData = await fetchHostProfile();
      if (!hostData) {
        setHost(null);
        setLoading(false);
        return;
      }
      setHost(hostData);
      if (isUuid(hostData.organizerId)) {
        const [banks, docs] = await Promise.all([
          organizerApi.getBankAccounts(hostData.organizerId, user?.token).catch(() => []),
          organizerApi.getDocuments(hostData.organizerId, user?.token).catch(() => [])
        ]);
        setBankAccounts(Array.isArray(banks) ? banks : []);
        setDocuments(Array.isArray(docs) ? docs : []);
      }
    } catch (err) {
      showToast?.(err?.message || 'Could not load host application status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  const handleReuploadSubmit = async (docId) => {
    if (!reuploadKey.trim()) {
      showToast?.('Check the temporary upload box or enter a storage key.');
      return;
    }
    try {
      await organizerApi.reUploadDocument(docId, { storageKey: reuploadKey.trim() }, user?.token);
      setReuploadingId(null);
      setReuploadKey('');
      setReuploadMockChecked(false);
      showToast?.('Document re-uploaded for review.');
      loadAll();
    } catch (err) {
      showToast?.(err?.message || 'Failed to re-upload document.');
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center text-sm text-[#5C564E]">
        Loading your Host status...
      </div>
    );
  }

  if (!host) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-8 text-center space-y-4">
          <h1 className="font-hero-display text-2xl font-extrabold text-[#1A1816]">
            No Host profile found yet
          </h1>
          <p className="text-xs sm:text-sm text-[#5C564E]">
            Complete your 3-step Host Signup to start publishing Weekend experiences.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
            >
              Back to Profile
            </button>
            <button
              type="button"
              onClick={onStartSignup}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00A8C6] text-white text-xs font-bold cursor-pointer"
            >
              <span>Start Host Signup</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const statusBadgeColor =
    host.verificationStatus === 'VERIFIED'
      ? 'bg-[#00A8C6] text-white'
      : host.verificationStatus === 'REJECTED'
        ? 'bg-[#C53030] text-white'
        : 'bg-white text-[#1A1816]';

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C564E] hover:text-[#1A1816] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to My Profile</span>
      </button>

      {/* Host Status Header */}
      <div className="bg-[#F7E7C8] rounded-[28px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${statusBadgeColor}`}>
            {host.verificationStatus === 'VERIFIED' ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-[#00A8C6]" />
            )}
            <span>Verification: {host.verificationStatus}</span>
          </span>
          <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold text-[#1A1816]">
            {host.organizerName}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C564E] flex flex-wrap items-center gap-2">
            {host.city && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#1A1816]">
                <MapPin className="w-3.5 h-3.5 text-[#00A8C6]" />
                {host.city}
              </span>
            )}
            <span>{host.description}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenStudio}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1A1816] hover:bg-[#00A8C6] text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-center shrink-0"
        >
          <span>Open Host Studio</span>
          <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
        </button>
      </div>

      {/* Bank Accounts & Documents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1816]">
            <Landmark className="w-4 h-4 text-[#00A8C6]" />
            <span>Payout Bank Accounts</span>
          </div>

          {bankAccounts.length > 0 ? (
            <div className="space-y-3">
              {bankAccounts.map((b) => (
                <div key={b.bankAccountId} className="bg-[#FAF9F6] rounded-2xl p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1A1816]">
                      {b.accountHolderName}
                    </span>
                    {b.primary && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F7E7C8] text-[10px] font-bold text-[#1A1816]">
                        Primary
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5C564E]">
                    A/C: {b.accountNumber} · IFSC: {b.ifsc}
                  </p>
                  {b.upiId && <p className="text-[11px] text-[#5C564E]">UPI: {b.upiId}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#5C564E]">No bank account added yet.</p>
          )}
        </div>

        <div className="bg-white border border-[#1A1816]/8 rounded-[28px] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1816]">
            <FileCheck2 className="w-4 h-4 text-[#00A8C6]" />
            <span>KYC Documents</span>
          </div>

          {documents.length > 0 ? (
            <div className="space-y-3">
              {documents.map((d) => (
                <div key={d.documentId} className="bg-[#FAF9F6] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1A1816]">{d.documentType}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#1A1816]/10 text-[10px] font-bold text-[#1A1816]">
                      {d.verificationStatus}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C564E] truncate">{d.storageKey}</p>
                  {d.rejectionReason && (
                    <p className="text-xs font-semibold text-[#C53030] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{d.rejectionReason}</span>
                    </p>
                  )}
                  {d.verificationStatus === 'REJECTED' && (
                    reuploadingId === d.documentId ? (
                      <div className="space-y-2 pt-1">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#1A1816] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={reuploadMockChecked}
                            onChange={(e) => {
                              setReuploadMockChecked(e.target.checked);
                              setReuploadKey(
                                e.target.checked
                                  ? `kyc/${user?.id || 'host'}-reupload-${Date.now()}.pdf`
                                  : ''
                              );
                            }}
                            className="w-4 h-4 accent-[#00A8C6]"
                          />
                          <Upload className="w-3.5 h-3.5 text-[#00A8C6]" />
                          <span>Mark replacement as uploaded</span>
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleReuploadSubmit(d.documentId)}
                            className="px-4 py-1.5 rounded-full bg-[#00A8C6] text-white text-xs font-bold cursor-pointer"
                          >
                            Submit
                          </button>
                          <button
                            type="button"
                            onClick={() => setReuploadingId(null)}
                            className="px-3 py-1.5 rounded-full border border-[#1A1816]/15 text-xs font-bold text-[#5C564E] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReuploadingId(d.documentId)}
                        className="text-xs font-bold text-[#00A8C6] hover:underline cursor-pointer"
                      >
                        Re-upload document →
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#5C564E]">No KYC documents uploaded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
