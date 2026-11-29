// @ts-nocheck
'use client';

import React, { useState } from 'react';
import AppLogo from './AppLogo';
import {
  User as FiUser,
  Lock as FiLock,
  Eye as FiEye,
  EyeOff as FiEyeOff,
  AlertCircle as FiAlertCircle,
  ChevronDown as FiChevronDown,
  FileText as FiFileText,
  CreditCard as FiCreditCard,
  Bell as FiBell,
  CheckCircle2 as FiCheckCircle
} from 'lucide-react';

interface LoginScreenProps {
  loginRole: string;
  setLoginRole: (role: string) => void;
  loginUsername: string;
  setLoginUsername: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  loginError: string;
  setLoginError: (err: string) => void;
  schools: any[];
  activeSchoolId: string;
  setActiveSchoolId: (id: string) => void;
  activeSchool: any;
  handleCredentialLogin: (e: React.FormEvent) => void;
  setIsAuthenticated: (val: boolean) => void;
  setActiveRole: (role: string) => void;
  setSuperAdminTab: (tab: string) => void;
  setAdminTab: (tab: string) => void;
  setTeacherTab: (tab: string) => void;
  setParentBottomTab: (tab: string) => void;
  setActiveTeacherId: (id: string) => void;
  setActiveParentMobile: (mobile: string) => void;
  setSelectedChildId: (id: string) => void;
  teachers: any[];
  students: any[];
}

export default function LoginScreen({
  loginUsername,
  setLoginUsername,
  loginPassword,
  setLoginPassword,
  showPassword,
  setShowPassword,
  loginError,
  setLoginError,
  handleCredentialLogin
}: LoginScreenProps) {
  const [rememberMe, setRememberMe] = useState(true);

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFF6E8] text-[#13254B] flex flex-col items-center justify-center p-3 sm:p-6 select-none font-sans overflow-x-hidden">
      {/* Main Container Frame - Funda Aesthetics */}
      <div className="w-full max-w-[420px] min-h-[710px] bg-white rounded-[36px] shadow-[0_15px_50px_rgba(19,37,75,0.12)] border border-[#EAE3D2] overflow-hidden relative flex flex-col justify-between">

        {/* Top Brand Header Section (Chalkboard Navy + Sky Accents) */}
        <div className="w-full bg-[#13254B] text-white p-7 pb-8 relative flex flex-col justify-between overflow-hidden">
          {/* Decorative Sun & Sky Blobs */}
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#5AB0F5] opacity-20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute top-1/2 -left-10 w-28 h-28 bg-[#FFC940] opacity-15 rounded-full blur-xl pointer-events-none" />

          {/* Logo Header */}
          <div className="flex items-center justify-between relative z-10 mb-6">
            <AppLogo size="md" showText light />
            <span className="text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full bg-[#5AB0F5]/20 text-[#5AB0F5] border border-[#5AB0F5]/30">
              School App
            </span>
          </div>

          {/* Value Prop Heading */}
          <div className="relative z-10">
            <h1 className="text-[26px] font-bold font-['Fredoka',sans-serif] leading-tight text-white mb-2">
              School news, <br />
              <span className="text-[#5AB0F5]">without the group chats.</span>
            </h1>
            <p className="text-[#FFF6E8]/80 text-[12.5px] leading-relaxed font-medium">
              One calm feed for daily homework, teacher updates, and school circulars.
            </p>
          </div>

          {/* Quick Feature Badges */}
          <div className="flex items-center gap-2 mt-5 relative z-10">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-semibold text-white/90 backdrop-blur-sm">
              <FiBell className="w-3.5 h-3.5 text-[#FFC940]" />
              <span>Circulars</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-semibold text-white/90 backdrop-blur-sm">
              <FiFileText className="w-3.5 h-3.5 text-[#34B27B]" />
              <span>Homework</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-semibold text-white/90 backdrop-blur-sm">
              <FiCheckCircle className="w-3.5 h-3.5 text-[#FF7A30]" />
              <span>Progress</span>
            </div>
          </div>
        </div>

        {/* Bottom Form Sheet Container */}
        <div className="w-full bg-white rounded-t-[32px] -mt-4 p-6 sm:p-7 relative z-20 flex-1 flex flex-col justify-between">
          <div>
            {/* Form Title */}
            <div className="mb-5 pt-1">
              <h2 className="text-[22px] font-bold font-['Fredoka',sans-serif] text-[#13254B]">
                Sign in to <span className="text-[#FF7A30]">Homework.</span>
              </h2>
              <p className="text-slate-500 text-[12.5px] font-medium mt-0.5">
                Enter your username/email and password to continue.
              </p>
            </div>

            {/* Credentials Form */}
            <form onSubmit={handleCredentialLogin} className="space-y-4">
              {loginError && (
                <div className="p-3.5 rounded-2xl bg-[#EF5D86]/10 border border-[#EF5D86]/30 text-[#EF5D86] text-xs font-semibold flex items-center gap-2">
                  <FiAlertCircle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Username Field */}
              <div>
                <label className="block text-[11.5px] font-bold text-[#13254B] mb-1.5 ml-0.5">
                  Username / Email / Mobile
                </label>
                <div className="relative">
                  <FiUser className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="e.g. 9840012345 or anita.sharma"
                    className="w-full h-12 pl-11 pr-4 rounded-2xl bg-[#FFF6E8]/60 border border-[#E0D8C8] text-sm font-medium text-[#13254B] placeholder:text-slate-400 focus:border-[#FF7A30] focus:bg-white focus:ring-4 focus:ring-[#FF7A30]/15 outline-none transition"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-[11.5px] font-bold text-[#13254B] mb-1.5 ml-0.5">
                  Password
                </label>
                <div className="relative">
                  <FiLock className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-12 pl-11 pr-11 rounded-2xl bg-[#FFF6E8]/60 border border-[#E0D8C8] text-sm font-medium text-[#13254B] placeholder:text-slate-400 focus:border-[#FF7A30] focus:bg-white focus:ring-4 focus:ring-[#FF7A30]/15 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#13254B]"
                  >
                    {showPassword ? <FiEyeOff className="w-4.5 h-4.5" /> : <FiEye className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#D0C8B8] text-[#FF7A30] focus:ring-[#FF7A30]"
                  />
                  <span className="text-xs text-slate-600 font-medium">Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => alert('Password reset instructions sent to your account.')}
                  className="text-xs font-semibold text-[#FF7A30] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {/* Primary Tangerine Login Button */}
              <button
                type="submit"
                className="w-full h-12 bg-[#FF7A30] hover:bg-[#E0641B] active:scale-[0.99] text-white text-base font-bold font-['Fredoka',sans-serif] rounded-2xl shadow-md shadow-[#FF7A30]/25 transition duration-150 mt-2 flex items-center justify-center gap-2"
              >
                <span>Sign in</span>
              </button>
            </form>
          </div>

          {/* Quick Auto-Detect Credentials Accordion */}
          <div className="mt-4 pt-3 border-t border-[#F0E9DC]">
            <details className="group">
              <summary className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#13254B]/50 cursor-pointer select-none list-none">
                <span>⚡ Quick Demo Credentials</span>
                <FiChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername('9840012345');
                    setLoginPassword('password123');
                  }}
                  className="px-2 py-1.5 rounded-xl bg-[#FFF6E8] hover:bg-[#FF7A30]/10 text-[#13254B] text-[11px] font-bold text-center truncate border border-[#E0D8C8] transition"
                >
                  Parent (9840012345)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername('anita.sharma');
                    setLoginPassword('password123');
                  }}
                  className="px-2 py-1.5 rounded-xl bg-[#FFF6E8] hover:bg-[#FF7A30]/10 text-[#13254B] text-[11px] font-bold text-center truncate border border-[#E0D8C8] transition"
                >
                  Faculty (anita.sharma)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername('admin');
                    setLoginPassword('password123');
                  }}
                  className="px-2 py-1.5 rounded-xl bg-[#FFF6E8] hover:bg-[#FF7A30]/10 text-[#13254B] text-[11px] font-bold text-center truncate border border-[#E0D8C8] transition"
                >
                  School Admin (admin)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername('superadmin');
                    setLoginPassword('password123');
                  }}
                  className="px-2 py-1.5 rounded-xl bg-[#FFF6E8] hover:bg-[#FF7A30]/10 text-[#13254B] text-[11px] font-bold text-center truncate border border-[#E0D8C8] transition"
                >
                  Super Admin (superadmin)
                </button>
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
