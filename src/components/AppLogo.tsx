import React, { useId } from 'react';

export interface AppLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  subtitle?: string;
  className?: string;
  iconOnly?: boolean;
  light?: boolean;
}

export function AppLogoIcon({ size = 'md', className = '' }: { size?: AppLogoProps['size']; className?: string }) {
  const uniqueId = useId().replace(/:/g, '');
  const gradId = `logo-grad-${uniqueId}`;

  const sizeDimensions = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14',
  }[size];

  return (
    <div
      className={`relative shrink-0 rounded-xl overflow-hidden shadow-sm shadow-blue-600/30 transition-transform duration-200 hover:scale-[1.03] ${sizeDimensions} ${className}`}
      title="Homework Management Portal"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm select-none"
      >
        <defs>
          <linearGradient id={`${gradId}-bg`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`${gradId}-page`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EFF6FF" />
          </linearGradient>
          <linearGradient id={`${gradId}-star`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#EAB308" />
          </linearGradient>
          <filter id={`${gradId}-shadow`} x="-15%" y="0%" width="130%" height="135%">
            <feDropShadow dx="0" dy="2" stdDeviation="1.5" floodColor="#0F172A" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* Squircle base */}
        <rect width="48" height="48" rx="12" fill={`url(#${gradId}-bg)`} />

        {/* Ambient top glass gloss */}
        <path
          d="M2 13C2 6.92487 6.92487 2 13 2H35C41.0751 2 46 6.92487 46 13V18C32 18 16 20 2 24V13Z"
          fill="white"
          fillOpacity="0.12"
        />
        {/* Subtle border ring */}
        <rect
          x="0.75"
          y="0.75"
          width="46.5"
          height="46.5"
          rx="11.25"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="1.5"
        />

        {/* Book Folio (Knowledge / Homework) */}
        <g filter={`url(#${gradId}-shadow)`}>
          {/* Left Page */}
          <path
            d="M23 21.2C18.6 19.8 14.2 20.5 11.2 21.9C10.4 22.3 9.9 23.1 9.9 24V34.2C9.9 35.2 10.9 36 11.9 35.6C14.7 34.4 18.6 33.9 23 35.4V21.2Z"
            fill={`url(#${gradId}-page)`}
          />
          {/* Right Page */}
          <path
            d="M25 21.2C29.4 19.8 33.8 20.5 36.8 21.9C37.6 22.3 38.1 23.1 38.1 24V34.2C38.1 35.2 37.1 36 36.1 35.6C33.3 34.4 29.4 33.9 25 35.4V21.2Z"
            fill="#FFFFFF"
          />
          {/* Spine fold line */}
          <path d="M24 20.8V35.4" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />

          {/* Page guideline details */}
          <path d="M13.5 26.5C16.2 25.7 19 25.8 20.5 26.3" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M13.5 30C16.2 29.2 19 29.3 20.5 29.8" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M27.5 26.3C29 25.8 31.8 25.7 34.5 26.5" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M27.5 29.8C29 29.3 31.8 29.2 34.5 30" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* Star of Excellence & Mastery */}
        <path
          d="M24 8.5L25.3 12.4C25.6 13.2 26.3 13.8 27.1 14.1L31 15.2L27.1 16.3C26.3 16.6 25.6 17.2 25.3 18L24 21.9L22.7 18C22.4 17.2 21.7 16.6 20.9 16.3L17 15.2L20.9 14.1C21.7 13.8 22.4 13.2 22.7 12.4L24 8.5Z"
          fill={`url(#${gradId}-star)`}
        />
      </svg>
    </div>
  );
}

export default function AppLogo({
  size = 'md',
  showText = false,
  subtitle,
  className = '',
  iconOnly = false,
  light = false,
}: AppLogoProps) {
  const textSizes = {
    xs: 'text-sm',
    sm: 'text-[15px]',
    md: 'text-[17px]',
    lg: 'text-[20px]',
    xl: 'text-[24px]',
  }[size];

  const subTextSizes = {
    xs: 'text-[10px]',
    sm: 'text-[11px]',
    md: 'text-[11.5px]',
    lg: 'text-[12.5px]',
    xl: 'text-[13.5px]',
  }[size];

  if (iconOnly || !showText) {
    return <AppLogoIcon size={size} className={className} />;
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <AppLogoIcon size={size} />
      <div className="flex flex-col leading-tight select-none">
        <span className={`font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'} ${textSizes}`}>
          Homework<span className={light ? 'text-blue-200' : 'text-blue-600'}>.</span>
        </span>
        {subtitle && (
          <span className={`${light ? 'text-blue-100/90' : 'text-slate-400'} font-medium tracking-normal line-clamp-1 ${subTextSizes}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
