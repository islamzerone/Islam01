import React from 'react';
import {
  Compass,
  Calendar,
  Coins,
  Star,
  Heart,
  Droplets,
  Moon,
  Tent,
  Utensils,
  BedDouble,
  Shirt,
  CloudRain,
  User,
  Sparkles,
  HandHeart,
  CircleDot,
  ShieldCheck,
} from 'lucide-react';

export const MasjidGlyph: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Crescent & Spire */}
    <path d="M12 2V4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path
      d="M10.7 2.2a1.65 1.65 0 1 0 2.6 0 1.25 1.25 0 1 1-2.6 0Z"
      fill="currentColor"
    />
    {/* Grand Central Onion Dome */}
    <path
      d="M12 4.6C9.7 6.3 7.7 8.3 7.7 10.6c0 .8.3 1.4.7 1.7h7.2c.4-.3.7-.9.7-1.7 0-2.3-2-4.3-4.3-6Z"
      fill="currentColor"
    />
    {/* Central Sanctuary & Mihrab Arch Cutout */}
    <path
      d="M7.2 13.4h9.6V21h-3.1v-3.5c0-1.2-1.7-2.2-1.7-2.2s-1.7 1-1.7 2.2V21H7.2v-7.6Z"
      fill="currentColor"
    />
    {/* Left Minaret */}
    <path d="M4.2 6.8 3.1 9.5h2.2L4.2 6.8Z" fill="currentColor" />
    <path d="M2.8 10.2h2.8M3.3 10.2v3.6M2.7 14h3M3.2 14v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    {/* Right Minaret */}
    <path d="M19.8 6.8 18.7 9.5h2.2l-1.1-2.7Z" fill="currentColor" />
    <path d="M18.4 10.2h2.8M18.9 10.2v3.6M18.3 14h3M18.8 14v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    {/* Base Ground Line */}
    <path d="M2 21h20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const ISLAM01_LOGO_SRC = '/assets/aistudio/FB_IMG_1794836964701_fd20ffca.jpg';

export const MasjidBrandLogo: React.FC<{ className?: string; rounded?: boolean }> = ({
  className = 'w-24 h-24',
  rounded = false,
}) => (
  <span
    className={`inline-flex items-center justify-center bg-white overflow-hidden select-none shrink-0 ${
      rounded ? 'rounded-full' : 'rounded-2xl'
    } ${className}`}
  >
    <img
      src={ISLAM01_LOGO_SRC}
      alt="Islam01"
      className="w-full h-full object-contain scale-[1.24]"
      loading="eager"
      decoding="async"
    />
  </span>
);

export const IconGlyph: React.FC<{ name: string; className?: string; filled?: boolean }> = ({
  name,
  className = 'w-5 h-5',
  filled = false,
}) => {
  const dockStroke = filled ? 2 : 1.75;
  const fillAlpha = filled ? 0.14 : 0;
  switch (name) {
    case 'home':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={dockStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M4 10.6 12 4l8 6.6v8.6a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 19.2v-8.6Z"
            fill="currentColor"
            fillOpacity={fillAlpha}
          />
          <path d="M9.8 20.8v-5.1a2.2 2.2 0 0 1 4.4 0v5.1" />
        </svg>
      );
    case 'quran':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={dockStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Closed Mushaf Cover & Spine */}
          <path
            d="M6.2 3.2h10.4a2.2 2.2 0 0 1 2.2 2.2v12.1H7.8a2 2 0 0 0-2 2V5.4a2.2 2.2 0 0 1 .4-2.2Z"
            fill="currentColor"
            fillOpacity={fillAlpha}
          />
          <path d="M5.8 5.4v14.1a2 2 0 0 0 2 2h11v-4" />
          {/* 8-Pointed Rub el Hizb Star on Cover */}
          <rect x="10.2" y="7.7" width="4.4" height="4.4" rx="0.4" strokeWidth={dockStroke * 0.85} />
          <rect
            x="10.2"
            y="7.7"
            width="4.4"
            height="4.4"
            rx="0.4"
            transform="rotate(45 12.4 9.9)"
            strokeWidth={dockStroke * 0.85}
          />
        </svg>
      );
    case 'hadith':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={dockStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* 8-lobed Islamic Scalloped Star Rosette */}
          <path
            d="M12 3.2c1.1 0 1.8 1.2 2.8 1.6s2.3-.2 3.1.6.2 2.1.6 3.1 1.6 1.7 1.6 2.8-1.2 1.8-1.6 2.8.2 2.3-.6 3.1-2.1.2-3.1.6-1.7 1.6-2.8 1.6-1.8-1.2-2.8-1.6-2.3.2-3.1-.6-.2-2.1-.6-3.1-1.6-1.7-1.6-2.8 1.2-1.8 1.6-2.8-.2-2.3.6-3.1 2.1-.2 3.1-.6S10.9 3.2 12 3.2Z"
            fill="currentColor"
            fillOpacity={fillAlpha}
          />
        </svg>
      );
    case 'kaaba':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={dockStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Rolled Left Edge of Prayer Mat (Janamaz) */}
          <rect
            x="3.3"
            y="5"
            width="3.2"
            height="14"
            rx="1.6"
            fill="currentColor"
            fillOpacity={fillAlpha}
          />
          {/* Mat Body */}
          <path
            d="M6.5 6.4h10.8a1.2 1.2 0 0 1 1.2 1.2v8.8a1.2 1.2 0 0 1-1.2 1.2H6.5"
            fill="currentColor"
            fillOpacity={fillAlpha}
          />
          {/* Inner Mihrab Arch */}
          <path d="M9.4 9.1h3l2.4 2.9-2.4 2.9h-3" strokeWidth={dockStroke * 0.9} />
          {/* Right Fringes / Tassels */}
          <path d="M18.6 8.2h2.1M18.6 10.7h2.1M18.6 13.3h2.1M18.6 15.8h2.1" />
        </svg>
      );
    case 'more':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={dockStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.6" fill="currentColor" fillOpacity={fillAlpha} />
          <circle cx="8.7" cy="12" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="15.3" cy="12" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'mosque':
      return <MasjidGlyph className={className} />;
    case 'drop':
      return <Droplets className={className} />;
    case 'coffin':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M9.5 2.5h5L19 9l-2.5 12.5h-9L5 9z" />
          <path d="M10 10h4" />
        </svg>
      );
    case 'finger':
      return <Sparkles className={className} />;
    case 'hands':
      return <HandHeart className={className} />;
    case 'alif':
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <text x="12" y="18" textAnchor="middle" fontSize="18" fontFamily="Amiri, serif" fill="currentColor">
            ب
          </text>
          <circle cx="12" cy="21" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'moon':
      return <Moon className={className} />;
    case 'tent':
      return <Tent className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'beads':
      return <CircleDot className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'heart':
      return <Heart className={className} fill={filled ? 'currentColor' : 'none'} />;
    case 'utensil':
      return <Utensils className={className} />;
    case 'bed':
      return <BedDouble className={className} />;
    case 'shirt':
      return <Shirt className={className} />;
    case 'rain':
      return <CloudRain className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'zakat':
      return <Coins className={className} />;
    case 'user':
    default:
      return <User className={className} />;
  }
};
