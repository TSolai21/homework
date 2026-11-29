'use client';

import React, { useState } from 'react';

export interface SchoolLogoProps {
  school?: {
    id?: string;
    name?: string;
    shortName?: string;
    logoUrl?: string;
    board?: string;
    city?: string;
    status?: string;
  } | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  shape?: 'squircle' | 'circle' | 'rounded';
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6', text: 'text-[9px]', icon: 'w-3 h-3', radius: 'rounded-md' },
  sm: { box: 'w-8 h-8', text: 'text-[11px]', icon: 'w-4 h-4', radius: 'rounded-lg' },
  md: { box: 'w-10 h-10', text: 'text-xs', icon: 'w-5 h-5', radius: 'rounded-xl' },
  lg: { box: 'w-12 h-12', text: 'text-sm', icon: 'w-6 h-6', radius: 'rounded-xl' },
  xl: { box: 'w-16 h-16', text: 'text-base', icon: 'w-8 h-8', radius: 'rounded-2xl' },
  '2xl': { box: 'w-20 h-20', text: 'text-lg', icon: 'w-10 h-10', radius: 'rounded-2xl' }
};

// Deterministic academic color themes for auto-generated school crests
const CREST_PALETTES = [
  { bg: 'from-blue-600 via-blue-700 to-indigo-900', border: 'border-blue-400/30', text: 'text-white', accent: '#93C5FD' },
  { bg: 'from-emerald-600 via-teal-700 to-emerald-950', border: 'border-emerald-400/30', text: 'text-white', accent: '#6EE7B7' },
  { bg: 'from-indigo-600 via-indigo-700 to-purple-950', border: 'border-indigo-400/30', text: 'text-white', accent: '#C4B5FD' },
  { bg: 'from-amber-600 via-orange-700 to-amber-950', border: 'border-amber-400/30', text: 'text-white', accent: '#FDE68A' },
  { bg: 'from-rose-600 via-red-700 to-rose-950', border: 'border-rose-400/30', text: 'text-white', accent: '#FECDD3' },
  { bg: 'from-slate-700 via-slate-800 to-slate-950', border: 'border-slate-500/30', text: 'text-white', accent: '#E2E8F0' },
  { bg: 'from-cyan-600 via-sky-700 to-blue-950', border: 'border-cyan-400/30', text: 'text-white', accent: '#A5F3FC' }
];

export function SchoolLogo({
  school,
  size = 'md',
  className = '',
  shape = 'squircle'
}: SchoolLogoProps) {
  const [imageError, setImageError] = useState(false);
  const sizeConfig = SIZE_MAP[size] || SIZE_MAP.md;

  // Extract school initials (e.g. "Vidya Mandir" -> "VM")
  const rawName = school?.shortName || school?.name || 'School';
  const initials = rawName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'SC';

  // Compute deterministic hash from name
  let hash = 0;
  for (let i = 0; i < rawName.length; i++) {
    hash = rawName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const theme = CREST_PALETTES[Math.abs(hash) % CREST_PALETTES.length];

  const shapeClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
      ? 'rounded-lg'
      : sizeConfig.radius;

  // 1. Render Custom Image Logo if provided and not errored
  if (school?.logoUrl && !imageError) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-white border border-slate-200/90 shadow-sm flex items-center justify-center ${sizeConfig.box} ${shapeClass} ${className}`}
        title={school.name || 'School Logo'}
      >
        <img
          src={school.logoUrl}
          alt={school.name ? `${school.name} logo` : 'School logo'}
          className="w-full h-full object-contain p-1 select-none"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  // 2. Render Distinctive Generated Academic Crest / Emblem
  const isSuspended = school?.status === 'Suspended';

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center font-bold tracking-tight select-none shadow-sm overflow-hidden bg-gradient-to-br ${
        isSuspended ? 'from-amber-100 to-amber-200 text-amber-800 border-amber-300' : `${theme.bg} ${theme.text} border ${theme.border}`
      } ${sizeConfig.box} ${shapeClass} ${className}`}
      title={school?.name || 'School Campus'}
    >
      {/* Subtle academic background watermark */}
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
      >
        <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
        <path d="M20 7L28 12L20 17L12 12L20 7Z" fill="currentColor" opacity="0.4" />
        <path d="M15 14.5V23C15 25.5 17.2 27.5 20 27.5C22.8 27.5 25 25.5 25 23V14.5" stroke="currentColor" strokeWidth="1.2" />
      </svg>

      {/* Monogram initials */}
      <span className={`relative z-10 ${sizeConfig.text} font-black drop-shadow-xs`}>
        {initials}
      </span>
    </div>
  );
}

// ============================================================================
// CURATED PRESET SCHOOL LOGOS (Instant one-click presets for onboarding)
// ============================================================================
export const PRESET_SCHOOL_LOGOS = [
  {
    id: 'crest-laurel',
    name: 'Academic Shield & Laurels',
    category: 'Traditional',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80' width='80' height='80'><rect width='80' height='80' rx='20' fill='%231E3A8A'/><path d='M40 14L62 24V44C62 56 40 68 40 68C40 68 18 56 18 44V24L40 14Z' fill='%232563EB' stroke='%23FCD34D' stroke-width='2.5'/><path d='M40 28L48 33L40 38L32 33L40 28Z' fill='%23FDE047'/><path d='M35 35V45C35 47 37 49 40 49C43 49 45 47 45 45V35' stroke='%23FFFFFF' stroke-width='2'/><path d='M25 44C27 49 32 54 40 56C48 54 53 49 55 44' stroke='%23FCD34D' stroke-width='2' stroke-dasharray='1 3'/></svg>"
  },
  {
    id: 'crest-stem',
    name: 'STEM & Global Academy',
    category: 'Modern STEM',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80' width='80' height='80'><rect width='80' height='80' rx='20' fill='%23064E3B'/><circle cx='40' cy='40' r='26' fill='%23059669' stroke='%236EE7B7' stroke-width='2'/><path d='M28 40C28 32 52 32 52 40C52 48 28 48 28 40Z' stroke='%23A7F3D0' stroke-width='1.5' stroke-dasharray='3 2'/><path d='M40 25L51 32L40 39L29 32L40 25Z' fill='%23FDE68A'/><circle cx='40' cy='40' r='5' fill='%23FFFFFF'/></svg>"
  },
  {
    id: 'crest-heritage',
    name: 'Heritage Vidyalaya Seal',
    category: 'Heritage',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80' width='80' height='80'><rect width='80' height='80' rx='20' fill='%23881337'/><circle cx='40' cy='40' r='27' fill='%239F1239' stroke='%23FBCFE8' stroke-width='2'/><circle cx='40' cy='40' r='22' stroke='%23FDE047' stroke-width='1.5' stroke-dasharray='2 2'/><path d='M40 24V50M28 40H52' stroke='%23FDE047' stroke-width='2' stroke-linecap='round'/><circle cx='40' cy='40' r='7' fill='%23FFF1F2'/><path d='M36 38L40 34L44 38L40 42L36 38Z' fill='%23E11D48'/></svg>"
  },
  {
    id: 'crest-international',
    name: 'International World School',
    category: 'International',
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80' width='80' height='80'><rect width='80' height='80' rx='20' fill='%230F172A'/><rect x='16' y='16' width='48' height='48' rx='14' fill='%231E293B' stroke='%2338BDF8' stroke-width='2'/><circle cx='40' cy='40' r='16' stroke='%237DD3FC' stroke-width='1.5'/><ellipse cx='40' cy='40' rx='16' ry='6' stroke='%2338BDF8' stroke-width='1.2'/><path d='M40 20L43 30L53 33L43 36L40 46L37 36L27 33L37 30L40 20Z' fill='%23FDE047'/></svg>"
  }
];
