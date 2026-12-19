import React from 'react';
import { Mail, Phone, ShieldCheck, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ProfileSettingsPage = ({ onSwitchToHost, onSwitchToGuest, onLogout }) => {
  const { user } = useAuth();
  const isHost = user?.role === 'HOST';

  return (
    <div className="w-full max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      {/* Header */}
      <div className={`rounded-[28px] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${isHost ? 'bg-[#00A8C6] text-white' : 'bg-[#F7E7C8] text-[#1A1816]'}`}>
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-hero-display text-2xl font-extrabold shrink-0 ${isHost ? 'bg-white text-[#1A1816]' : 'bg-[#1A1816] text-white'}`}>
            {user?.avatarInitials || 'PD'}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${isHost ? 'bg-white/20 text-white' : 'bg-white text-[#1A1816]'}`}>
                {isHost ? 'HOST · FOUNDING ORGANIZER' : 'GUEST · MEMBER'}
              </span>
              {user?.isVerified && (
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isHost ? 'bg-[#F7E7C8] text-[#1A1816]' : 'bg-[#00A8C6] text-white'}`}>
                  ✓ Verified
                </span>
              )}
            </div>
            <h1 className="font-hero-display text-2xl sm:text-3xl font-extrabold">
              {user?.name || 'Parth Deshmukh'}
            </h1>
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            onClick={onSwitchToGuest}
            className="inline-flex items-center gap-2 bg-white hover:bg-[#FAF9F6] text-[#1A1816] rounded-full px-5 py-3 text-sm font-semibold transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Browse as Guest (Discover)</span>
            <ArrowRight className="w-4 h-4 text-[#00A8C6]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSwitchToHost}
            className="inline-flex items-center gap-2 bg-[#1A1816] hover:bg-[#2C2825] text-white rounded-full px-5 py-3 text-sm font-semibold transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Become a Host</span>
            <ArrowRight className="w-4 h-4 text-[#F7E7C8]" />
          </button>
        )}
      </div>

      {/* Account Details */}
      <div className="bg-white rounded-[28px] p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-extrabold text-[#1A1816]">
          {isHost ? 'Public Host Profile & Account' : 'Profile Settings'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#EFECE6]/60 rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#00A8C6]" /> Email Address
            </span>
            <span className="text-sm font-bold text-[#1A1816] block truncate">
              {user?.email || 'deshmukhparth080@gmail.com'}
            </span>
          </div>

          <div className="bg-[#EFECE6]/60 rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C564E] flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#00A8C6]" /> Mobile Number
            </span>
            <span className="text-sm font-bold text-[#1A1816] block">
              {user?.phone || '+91 98221 44021'}
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C564E]">
            <ShieldCheck className="w-4 h-4 text-[#00A8C6]" />
            {user?.isVerified
              ? `Identity Verified (${user.verifiedSuffix || 'DigiLocker / Aadhaar'})`
              : 'Identity Verification available at booking checkout'}
          </span>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFECE6] hover:bg-rose-50 hover:text-rose-600 text-xs font-bold text-[#1A1816] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
