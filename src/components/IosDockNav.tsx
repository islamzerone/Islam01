import React from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import type { Lang, TabId } from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import { IconGlyph } from './IconGlyph';

export interface DockNavItem {
  id: string;
  tab: TabId;
  icon: string;
  ur: string;
  en: string;
  tabs: TabId[];
}

interface IosDockNavProps {
  lang: Lang;
  activeTab: TabId;
  items: DockNavItem[];
  onNavigate: (tab: TabId) => void;
}

export const IosDockNav: React.FC<IosDockNavProps> = ({
  lang,
  activeTab,
  items,
  onNavigate,
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 android-bottom-nav pb-[env(safe-area-inset-bottom,0px)]">
      <LayoutGroup id="android-bottom-nav-group">
        <nav
          aria-label={lang === 'ur' ? 'نیچے نیویگیشن بار' : 'Bottom navigation bar'}
          className="max-w-lg mx-auto grid grid-flow-col auto-cols-fr items-stretch h-[66px] px-1"
        >
          {items.map((item) => {
            const isActive = item.tabs.includes(activeTab);
            const label = lang === 'ur' ? item.ur : item.en;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  onNavigate(item.tab);
                }}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                className="group relative flex flex-col items-center justify-center gap-0.5 min-h-[56px] px-1 py-1.5 select-none active:scale-[0.96] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--pri)] rounded-full"
              >
                {/* Rounded capsule active indicator */}
                <div className="relative flex items-center justify-center w-12 h-7">
                  {isActive && (
                    <motion.span
                      layoutId="android-nav-active-halo"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { duration: 0.2, ease: [0.2, 0, 0, 1] }
                      }
                      className="absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] pointer-events-none"
                    />
                  )}

                  <span
                    className={`relative z-10 flex items-center justify-center transition-colors duration-200 ${
                      isActive
                        ? 'text-[var(--pri)]'
                        : 'text-[var(--tx)]/80 group-hover:text-[var(--tx)]'
                    }`}
                  >
                    <IconGlyph
                      name={item.icon}
                      filled={isActive}
                      className="w-[22px] h-[22px] shrink-0"
                    />
                  </span>
                </div>

                <span
                  className={`relative z-10 leading-tight whitespace-nowrap truncate max-w-full transition-colors duration-200 ${
                    lang === 'ur' ? 'text-[11.5px]' : 'text-[11.5px] tracking-tight'
                  } ${
                    isActive
                      ? 'font-bold text-[var(--tx)]'
                      : 'font-normal text-[var(--tx)]/75'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </LayoutGroup>
    </div>
  );
};
