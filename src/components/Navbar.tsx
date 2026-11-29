import React from 'react';
import type { AccountType } from '../types/instantgig';

export type NavTab = 'browse' | 'how' | 'dashboard' | 'saved' | 'profile';

interface NavbarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  isSignedIn: boolean;
  accountType?: AccountType;
  onPrimaryAction: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onNavigate,
  isSignedIn,
  accountType,
  onPrimaryAction,
}) => {
  const navItems: { id: NavTab; label: string }[] = [
    { id: 'browse', label: 'Browse Gigs' },
    { id: 'how', label: 'How It Works' },
    { id: 'dashboard', label: accountType === 'employer' ? 'Dispatch' : 'Dashboard' },
    { id: 'saved', label: 'Saved' },
    { id: 'profile', label: 'Profile' },
  ];

  const primaryLabel = !isSignedIn
    ? 'Get Started'
    : accountType === 'employer'
      ? 'Post a gig'
      : 'Find a gig';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-violet-100">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="text-xl font-extrabold font-display tracking-tight text-[#1E1B4B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D28D9]"
        >
          InstantGig
        </button>

        {/* Zone 2: 5 single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-[#1E1B4B] font-semibold border-[#FACC15]'
                    : 'text-slate-600 border-transparent hover:text-[#6D28D9] hover:border-violet-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9]"
          >
            {primaryLabel}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-4 px-6 py-2 border-t border-violet-100 overflow-x-auto text-xs font-medium text-slate-600"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[#6D28D9] font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
