import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, Share2, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { Lang } from '../types/islam01';

interface PWAInstallButtonProps {
  lang: Lang;
  variant?: 'card' | 'button';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang, variant = 'button' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          onClick={install}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3.5 text-start shadow-sm hover:border-[var(--pri)] transition-colors min-h-[48px]"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--pri)] text-[var(--on)] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-[var(--tx)] truncate">
                {lang === 'ur' ? 'Islam01 اینڈرائیڈ ایپ انسٹال کریں' : 'Install Islam01 Android App'}
              </span>
              <span className="block text-xs text-[var(--mut)] truncate">
                {lang === 'ur' ? 'آف لائن استعمال اور ہوم اسکرین شارٹ کٹ' : 'Home screen access & offline ready'}
              </span>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold whitespace-nowrap shrink-0">
            <Download className="w-3.5 h-3.5" />
            {lang === 'ur' ? 'انسٹال' : 'Install'}
          </span>
        </button>
      );
    }

    return (
      <button
        onClick={install}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--pri)] px-4 py-3 text-sm font-semibold text-[var(--on)] hover:opacity-95 transition-opacity min-h-[44px] whitespace-nowrap"
      >
        <Download className="w-4 h-4" />
        {lang === 'ur' ? 'ایپ کے طور پر انسٹال کریں' : 'Install Android App'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-4 py-3 text-sm font-semibold text-[var(--tx)] hover:border-[var(--pri)] transition-colors min-h-[44px] whitespace-nowrap"
        >
          <Share2 className="w-4 h-4 text-[var(--pri)]" />
          {lang === 'ur' ? 'iPhone / iPad پر انسٹال کریں' : 'Install on iPhone / iPad'}
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-[var(--card)] border border-[var(--bd)] p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'ایپ انسٹال کرنے کا طریقہ' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[var(--mut)] hover:text-[var(--tx)]"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[var(--mut)] leading-relaxed">
                {lang === 'ur'
                  ? '1. سفاری براؤزر میں Share بٹن دبائیں۔\n2. نیچے اسکرول کر کے Add to Home Screen منتخب کریں۔'
                  : '1. Tap the Share button in Safari toolbar.\n2. Scroll down and tap Add to Home Screen.'}
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[var(--pri)] py-2.5 text-sm font-semibold text-[var(--on)] min-h-[44px]"
              >
                {lang === 'ur' ? 'بند کریں' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto z-40 flex items-center gap-2.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {lang === 'ur'
          ? 'آف لائن موڈ — محفوظ شدہ ڈیٹا استعمال ہو رہا ہے'
          : 'Offline Mode — Using cached data'}
      </span>
    </div>
  );
};
