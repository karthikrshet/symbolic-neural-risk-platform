'use client';

import React from 'react';
import Link from 'next/link';

interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textClassName?: string;
  subtextClassName?: string;
  href?: string;
  className?: string;
}

export function LogoIcon({ size = 'md', className = '' }: { size?: LogoProps['size']; className?: string }) {
  const dimensionMap = {
    xs: 'w-5 h-5',
    sm: 'w-7 h-7',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
    xl: 'w-12 h-12',
  };

  const pxMap = {
    xs: 20,
    sm: 28,
    md: 32,
    lg: 40,
    xl: 48,
  };

  const px = pxMap[size || 'md'];

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${dimensionMap[size || 'md']} ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-xs"
      >
        {/* Background Rounded Diamond / Hex Shape with Gradient */}
        <defs>
          <linearGradient id="logoGradPrimary" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1E40AF" />
            <stop offset="0.5" stopColor="#155EEF" />
            <stop offset="1" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="logoGradAccent" x1="12" y1="12" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#60A5FA" />
            <stop offset="1" stopColor="#93C5FD" />
          </linearGradient>
          <filter id="logoGlow" x="0" y="0" width="48" height="48" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#1E40AF" floodOpacity="0.25" />
          </filter>
        </defs>

        {/* Shield / Node Framework Boundary */}
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="10"
          fill="url(#logoGradPrimary)"
          stroke="#3B82F6"
          strokeWidth="1.5"
          filter="url(#logoGlow)"
        />

        {/* Neural Network Synaptic Edges */}
        <path
          d="M14 16 L24 24 L34 16"
          stroke="#93C5FD"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray="2 1.5"
          opacity="0.8"
        />
        <path
          d="M14 32 L24 24 L34 32"
          stroke="#93C5FD"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray="2 1.5"
          opacity="0.8"
        />
        <path
          d="M24 11 L24 37"
          stroke="#BFDBFE"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.6"
        />

        {/* Symbolic Logic Nexus / Center Decision Core (Stylized Logic Conjunction & Neural Node) */}
        <circle cx="24" cy="24" r="5" fill="#FFFFFF" />
        <circle cx="24" cy="24" r="2.5" fill="#155EEF" />

        {/* Neural Layer Input Nodes (Left & Right) */}
        <circle cx="14" cy="16" r="3" fill="#BFDBFE" stroke="#1E40AF" strokeWidth="1" />
        <circle cx="34" cy="16" r="3" fill="#BFDBFE" stroke="#1E40AF" strokeWidth="1" />
        <circle cx="14" cy="32" r="3" fill="#BFDBFE" stroke="#1E40AF" strokeWidth="1" />
        <circle cx="34" cy="32" r="3" fill="#BFDBFE" stroke="#1E40AF" strokeWidth="1" />

        {/* Symbolic Reasoning Peak Gate */}
        <path
          d="M21 11 L24 8 L27 11"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function Logo({
  size = 'md',
  showText = true,
  textClassName = '',
  subtextClassName = '',
  href,
  className = '',
}: LogoProps) {
  const content = (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoIcon size={size} />
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-bold tracking-tight text-slate-900 leading-none ${
                size === 'xs' || size === 'sm'
                  ? 'text-xs'
                  : size === 'md'
                  ? 'text-sm'
                  : size === 'lg'
                  ? 'text-base'
                  : 'text-lg'
              } ${textClassName}`}
            >
              Symbion<span className="text-blue-600 font-extrabold">AI</span>
            </span>
            <span className="text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-1 py-0.2 rounded uppercase tracking-wider">
              Hybrid
            </span>
          </div>
          <span
            className={`text-slate-500 font-medium leading-tight mt-0.5 ${
              size === 'xs' || size === 'sm'
                ? 'text-[10px]'
                : size === 'md'
                ? 'text-[11px]'
                : 'text-xs'
            } ${subtextClassName}`}
          >
            Symbolic-Neural Decision Support
          </span>
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md">
        {content}
      </Link>
    );
  }

  return content;
}
