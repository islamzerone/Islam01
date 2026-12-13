import React from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  Baby,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { Lang, TabId } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import { IconGlyph, MasjidBrandLogo } from './IconGlyph';

export interface SidebarNavItem {
  id: string;
  tab: TabId;
  icon: string;
  ur: string;
  en: string;
  tabs: TabId[];
}

interface GlassySidebarV5Props {
  lang: Lang;
  activeTab: TabId;
  mainNav: SidebarNavItem[];
  userName?: string | null;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  emailVerified?: boolean;
  hiddenTabs?: TabId[];
  hideKids?: boolean;
  isOwnerAdmin?: boolean;
  onOpenAdmin?: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenKidsMode: () => void;
  onOpenSettings: () => void;
}

const DIRECT_SHORTCUTS: {
  id: string;
  tab: TabId;
  icon: string;
  ur: string;
  en: string;
}[] = [
  { id: 'namaz', tab: 'namaz', icon: 'mosque', ur: 'اوقاتِ نماز', en: 'Prayer Times' },
  { id: 'mens', tab: 'mens', icon: 'shield', ur: "For Men's", en: "For Men's" },
  { id: 'womans', tab: 'womans', icon: 'heart', ur: 'For Women', en: 'For Women' },
  { id: 'qibla', tab: 'qibla', icon: 'compass', ur: 'قبلہ رخ', en: 'Qibla' },
  { id: 'tasbeeh', tab: 'tasbeeh', icon: 'beads', ur: 'تسبیح', en: 'Tasbeeh' },
  { id: 'zakat', tab: 'zakat', icon: 'zakat', ur: 'زکوٰۃ کیلکولیٹر', en: 'Zakat Calculator' },
  { id: 'cal', tab: 'cal', icon: 'calendar', ur: 'ہجری کیلنڈر', en: 'Calendar' },
];

export const GlassySidebarV5: React.FC<GlassySidebarV5Props> = ({
  lang,
  activeTab,
  mainNav,
  userName,
  userEmail,
  userPhotoUrl,
  emailVerified,
  hiddenTabs = [],
  hideKids = false,
  isOwnerAdmin = false,
  onOpenAdmin,
  onNavigate,
  onOpenKidsMode,
  onOpenSettings,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const isRtl = lang === 'ur';
  const hiddenSet = new Set(hiddenTabs);

  const handleSelectTab = (tab: TabId) => {
    triggerHaptic('tap');
    onNavigate(tab);
  };

  return (
    <aside
      aria-label={lang === 'ur' ? 'سائیڈ نیویگیشن' : 'Sidebar navigation'}
      className="hidden lg:flex fixed top-0 bottom-0 start-0 w-[268px] z-30 flex-col border-e border-[var(--bd)] app-sidebar"
    >
      <div className="flex flex-col h-full justify-between gap-4 p-3.5 overflow-y-auto overscroll-contain">
        <div className="space-y-4">
          {/* Clean Brand Header Card */}
          <div className="app-surface-card rounded-2xl p-3 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className="flex items-center gap-2.5 text-start min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)] rounded-xl"
            >
              <MasjidBrandLogo className="w-10 h-10 rounded-full border border-[var(--bd)] shrink-0" />
              <div className="min-w-0">
                <span className="block font-display text-2xl font-bold text-[var(--pri)] leading-none whitespace-nowrap">
                  Islam01
                </span>
                <span className="block text-[11px] font-medium text-[var(--mut)] mt-1 truncate">
                  {lang === 'ur' ? 'قرآن · حدیث · نماز' : 'Quran · Hadith · Prayer'}
                </span>
              </div>
            </button>
          </div>

        {/* Primary Rounded Navigation Group */}
        <div className="space-y-1.5">
          <div className="px-3 text-[11px] font-semibold text-[var(--mut)]">
            {lang === 'ur' ? 'بنیادی حصے' : 'Explore'}
          </div>
          <LayoutGroup id="sidebar-v5-desktop">
            <nav className="space-y-1" aria-label="Main navigation">
              {mainNav.map((item) => {
                const isActive = item.tabs.includes(activeTab);
                const label = lang === 'ur' ? item.ur : item.en;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelectTab(item.tab)}
                    className={`relative w-full flex items-center justify-between gap-2.5 px-4 py-2.5 rounded-full text-sm font-semibold transition-colors duration-200 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)] ${
                      isActive
                        ? 'text-[var(--on)]'
                        : 'text-[var(--tx)]/80 hover:text-[var(--tx)] hover:bg-[color-mix(in_srgb,var(--pri)_8%,transparent)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-v5-active-desktop"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { duration: 0.2, ease: [0.2, 0, 0, 1] }
                        }
                        className="absolute inset-0 rounded-full bg-[var(--pri)] pointer-events-none"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <IconGlyph name={item.icon} className="w-[18px] h-[18px] shrink-0" />
                      <span className="whitespace-nowrap truncate">{label}</span>
                    </span>
                    {isActive && (
                      <span className="relative z-10 opacity-85 shrink-0">
                        {isRtl ? (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </LayoutGroup>
        </div>

        {/* Direct Quick Sections Grid */}
        <div className="pt-2 border-t border-[var(--bd)]/70 space-y-2">
          <div className="px-3 text-[11px] font-semibold text-[var(--mut)]">
            {lang === 'ur' ? 'فوری رسائی' : 'Quick Access'}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {DIRECT_SHORTCUTS.filter((sc) => !hiddenSet.has(sc.tab)).map((sc) => {
              const isCurrent = activeTab === sc.tab;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleSelectTab(sc.tab)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold transition-colors duration-200 min-h-[40px] text-start border ${
                    isCurrent
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : 'bg-[var(--card)] border-[var(--bd)] text-[var(--tx)]/85 hover:text-[var(--pri)] hover:border-[var(--pri)]/45'
                  }`}
                >
                  <IconGlyph
                    name={sc.icon}
                    className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[var(--on)]' : 'text-[var(--pri)]'}`}
                  />
                  <span className="truncate whitespace-nowrap">
                    {lang === 'ur' ? sc.ur : sc.en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Control Dock */}
      <div className="space-y-2 pt-2 border-t border-[var(--bd)]/70">
        {isOwnerAdmin && onOpenAdmin && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onOpenAdmin();
            }}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-colors duration-200 min-h-[40px] ${
              activeTab === 'admin'
                ? 'bg-[var(--pri)] text-[var(--on)]'
                : 'bg-[var(--pri-soft)] text-[var(--pri)] border border-[var(--pri)]/35 hover:bg-[var(--pri)] hover:text-[var(--on)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{lang === 'ur' ? 'ایڈمن کنٹرول سینٹر' : 'Owner Admin Panel'}</span>
          </button>
        )}

        <div className={hideKids ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 gap-1.5'}>
          {!hideKids && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                onOpenKidsMode();
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_13%,transparent)] border border-[var(--acc)]/30 hover:border-[var(--acc)]/60 transition-colors min-h-[42px] whitespace-nowrap"
            >
              <Baby className="w-4 h-4 shrink-0" />
              <span className="truncate">{lang === 'ur' ? 'بچوں کا موڈ' : 'Kids Mode'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap');
              onOpenSettings();
            }}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-[var(--tx)] bg-[var(--card)] border border-[var(--bd)] hover:border-[var(--pri)] transition-colors min-h-[42px] whitespace-nowrap"
          >
            <Settings className="w-4 h-4 shrink-0 text-[var(--pri)]" />
            <span className="truncate">{lang === 'ur' ? 'سیٹنگز' : 'Settings'}</span>
          </button>
        </div>

        {/* Account / Profile Plate */}
        <button
          type="button"
          onClick={() => handleSelectTab(userName ? 'profile' : 'auth')}
          className={`w-full flex items-center justify-between gap-2.5 p-2.5 rounded-full text-start transition-colors min-h-[54px] border ${
            ['profile', 'about', 'admin'].includes(activeTab)
              ? 'bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] border-[var(--pri)]/50'
              : 'bg-[var(--card)] border-[var(--bd)] hover:border-[var(--pri)]/45'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full overflow-hidden bg-[color-mix(in_srgb,var(--pri)_15%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0 border border-[var(--bd)]">
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={userName || 'User profile'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : userName ? (
                emailVerified ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <User className="w-4 h-4" />
                )
              ) : (
                <LogIn className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--tx)] truncate">
                {userName || (lang === 'ur' ? 'لاگ ان / اکاؤنٹ' : 'Sign In / Account')}
              </div>
              <div className="text-[11px] text-[var(--mut)] truncate" dir="ltr">
                {userName
                  ? userEmail || (lang === 'ur' ? 'پروفائل و بک مارکس' : 'Profile & Bookmarks')
                  : lang === 'ur'
                    ? 'مہمان موڈ · کلاؤڈ سنک کریں'
                    : 'Guest · Sync across devices'}
              </div>
            </div>
          </div>
          {isRtl ? (
            <ChevronLeft className="w-4 h-4 text-[var(--mut)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--mut)] shrink-0" />
          )}
        </button>
      </div>
      </div>
    </aside>
  );
};
