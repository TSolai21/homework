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
  const gradId = `funda-logo-${uniqueId}`;

  const sizeDimensions = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14',
  }[size];

  return (
    <div
      className={`relative shrink-0 rounded-xl overflow-hidden shadow-sm transition-transform duration-200 hover:scale-[1.03] ${sizeDimensions} ${className}`}
      title="funda - School news, without the group chats"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full select-none"
      >
        <defs>
          <linearGradient id={`${gradId}-bg`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#13254B" />
            <stop offset="100%" stopColor="#0B1733" />
          </linearGradient>
        </defs>

        {/* Base Squircle */}
        <rect width="48" height="48" rx="12" fill={`url(#${gradId}-bg)`} />

        {/* FUNDA BOOK + SPEECH BUBBLE LOGO MARK */}
        {/* Left Book Page (School - Navy/Blue) */}
        <path
          d="M12 15C12 13.3 13.3 12 15 12C18.5 12 21.2 13.8 23 15.5V36C21 34.5 18 33 15 33C13.3 33 12 31.7 12 30V15Z"
          fill="#5AB0F5"
        />

        {/* Right Book Page (Parent Speech Bubble - Tangerine Orange) */}
        <path
          d="M25 15.5C26.8 13.8 29.5 12 33 12C34.7 12 36 13.3 36 15V30C36 31.7 34.7 33 33 33C30 33 27 34.5 25 36V15.5Z"
          fill="#FF7A30"
        />

        {/* Speech Bubble Tail on right page */}
        <path
          d="M33 33L38 38L35 32H33Z"
          fill="#FF7A30"
        />

        {/* Spine Dot above book (Orange / Sun Dot) */}
        <circle cx="24" cy="11" r="3" fill="#FFC940" />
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
    xs: 'text-base',
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-3xl',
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
      <div className="flex flex-col leading-none select-none">
        <span className={`font-['Fredoka',sans-serif] font-bold tracking-tight ${light ? 'text-white' : 'text-[#13254B]'} ${textSizes}`}>
          funda<span className="text-[#FF7A30]">.</span>
        </span>
        {subtitle && (
          <span className={`${light ? 'text-[#FFF6E8]/90' : 'text-slate-500'} font-medium tracking-normal mt-0.5 line-clamp-1 ${subTextSizes}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
