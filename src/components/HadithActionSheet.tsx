import React, { useState, useEffect } from 'react';
import { Bookmark, Share2, Copy, BookOpen, ExternalLink, Image as ImageIcon, X } from 'lucide-react';
import type { BookmarkDraft } from '../hooks/useBookmarks';
import type { HadithItem, Lang } from '../types/islam01';
import { makeHadithBookmarkId } from '../utils/bookmarkQueue';
import {
  localizeHadithGrade,
  localizeHadithSectionTitle,
  localizeRef,
} from '../utils/localize';
import { copyToClipboard, shareArabicAndTranslation } from '../utils/share';
import { sanitizeHttpUrl } from '../utils/security';

interface HadithActionSheetProps {
  item: HadithItem | null;
  lang: Lang;
  bookId: string;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (draft: BookmarkDraft) => void;
  onClose: () => void;
  onOpenShareCard?: (item: HadithItem) => void;
  onToast: (msg: string) => void;
}

export const HadithActionSheet: React.FC<HadithActionSheetProps> = ({
  item,
  lang,
  bookId,
  isBookmarked,
  onToggleBookmark,
  onClose,
  onOpenShareCard,
  onToast,
}) => {
  const [showRef, setShowRef] = useState(false);

  useEffect(() => {
    setShowRef(false);
  }, [item]);

  if (!item) return null;

  const refTitle = item.bk
    ? lang === 'ur'
      ? `${localizeRef(item.bk, lang)}${item.n ? ` · حدیث ${item.n}` : ''}${item.g ? ` (${localizeHadithGrade(item.g, lang)})` : ''}`
      : `${item.bk}${item.n ? ` · Hadith ${item.n}` : ''}${item.g ? ` (${item.g})` : ''}`
    : localizeRef(item.ref || '', lang);

  const fullReference = `${refTitle}${item.url ? `\n${item.url}` : ''}`;
  const shareText = `${item.ar}\n\n${item.ur || ''}\n\n— ${fullReference}\n\nIslam01: ${window.location.href.split('#')[0]}`;

  const handleCopy = async () => {
    await copyToClipboard(shareText);
    onToast(lang === 'ur' ? 'عربی اور ترجمہ کاپی ہو گیا' : 'Copied Arabic & translation');
    onClose();
  };

  const handleShare = () => {
    shareArabicAndTranslation({
      title: refTitle || 'Islam01 Hadith',
      arabic: item.ar,
      translation: item.ur,
      reference: fullReference,
      lang,
      onToast,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] bg-[var(--card)] border border-[var(--bd)]/80 px-4 pt-2.5 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 rounded-full bg-[var(--mut)]/35 mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between gap-2 pb-2.5 px-1">
          <span className="text-xs font-semibold text-[var(--mut)] truncate">{refTitle}</span>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--tx)] active:scale-95 transition-all"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-1 rounded-[20px] border border-[var(--bd)]/75 bg-[var(--bg)]/55 overflow-hidden divide-y divide-[var(--bd)]/60">
          {onOpenShareCard && (
            <button
              onClick={() => {
                onOpenShareCard(item);
                onClose();
              }}
              className="w-full flex items-center gap-3.5 py-3.5 px-4 text-start text-[var(--tx)] hover:bg-[var(--pri)]/8 active:bg-[var(--pri)]/12 transition-colors min-h-[48px]"
            >
              <span className="w-8 h-8 rounded-[10px] bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                <ImageIcon className="w-4 h-4" />
              </span>
              <span className="font-semibold text-sm">
                {lang === 'ur' ? 'شیئر کارڈ (تصویر) بنائیں' : 'Create Share Card'}
              </span>
            </button>
          )}
          {(() => {
            const bmBookId = item.bk ? bookId : 'daily';
            const bmId = makeHadithBookmarkId(bmBookId, item.n || '', item.ar);
            const bookmarked = isBookmarked(bmId);
            return (
              <button
                onClick={() => {
                  onToggleBookmark({
                    id: bmId,
                    type: 'hadith',
                    title: refTitle || 'Islam01 Hadith',
                    arabic: item.ar,
                    translation: item.ur || '',
                    reference: refTitle || item.ref || 'Islam01 Hadith',
                    surahNumber: 0,
                    ayahNumber: 0,
                    bookId: item.bk ? bookId : '',
                    hadithNumber: String(item.n ?? ''),
                  });
                  onClose();
                }}
                className="w-full flex items-center gap-3.5 py-3.5 px-4 text-start text-[var(--tx)] hover:bg-[var(--pri)]/8 active:bg-[var(--pri)]/12 transition-colors min-h-[48px]"
              >
                <span className="w-8 h-8 rounded-[10px] bg-[color-mix(in_srgb,var(--acc)_16%,transparent)] text-[var(--acc)] flex items-center justify-center shrink-0">
                  <Bookmark
                    className="w-4 h-4"
                    fill={bookmarked ? 'currentColor' : 'none'}
                  />
                </span>
                <span className="font-semibold text-sm">
                  {bookmarked
                    ? lang === 'ur'
                      ? 'بک مارک ہٹائیں'
                      : 'Remove bookmark'
                    : lang === 'ur'
                      ? 'بک مارک کریں'
                      : 'Bookmark'}
                </span>
              </button>
            );
          })()}
          <button
            onClick={handleShare}
            className="w-full flex items-center gap-3.5 py-3.5 px-4 text-start text-[var(--tx)] hover:bg-[var(--pri)]/8 active:bg-[var(--pri)]/12 transition-colors min-h-[48px]"
          >
            <span className="w-8 h-8 rounded-[10px] bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </span>
            <span className="font-semibold text-sm">{lang === 'ur' ? 'شیئر کریں' : 'Share'}</span>
          </button>
          <button
            onClick={handleCopy}
            className="w-full flex items-center gap-3.5 py-3.5 px-4 text-start text-[var(--tx)] hover:bg-[var(--pri)]/8 active:bg-[var(--pri)]/12 transition-colors min-h-[48px]"
          >
            <span className="w-8 h-8 rounded-[10px] bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              <Copy className="w-4 h-4" />
            </span>
            <span className="font-semibold text-sm">{lang === 'ur' ? 'کاپی کریں' : 'Copy'}</span>
          </button>
          <button
            onClick={() => setShowRef((v) => !v)}
            className="w-full flex items-center gap-3.5 py-3.5 px-4 text-start text-[var(--tx)] hover:bg-[var(--pri)]/8 active:bg-[var(--pri)]/12 transition-colors min-h-[48px]"
          >
            <span className="w-8 h-8 rounded-[10px] bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </span>
            <span className="font-semibold text-sm">{lang === 'ur' ? 'حوالہ' : 'Reference'}</span>
          </button>
        </div>

        {showRef && (
          <div className="mt-3 pt-3 border-t border-[var(--bd)] text-sm space-y-1.5 px-2">
            {item.bk && (
              <div className="font-bold text-[var(--tx)]">{localizeRef(item.bk, lang)}</div>
            )}
            {item.n !== '' && (
              <div className="text-[var(--mut)]">
                {lang === 'ur' ? 'حدیث نمبر:' : 'Hadith no.:'}{' '}
                <span className="text-[var(--tx)] font-medium tabular-nums">{item.n}</span>
              </div>
            )}
            {item.sec && (
              <div className="text-[var(--mut)]">
                {lang === 'ur' ? 'باب:' : 'Chapter:'}{' '}
                <span className="text-[var(--tx)]">
                  {localizeHadithSectionTitle(item.sec, lang)}
                </span>
              </div>
            )}
            {item.ref && (
              <div className="text-[var(--mut)]">
                {lang === 'ur' ? 'حوالہ:' : 'Reference:'}{' '}
                <span className="text-[var(--tx)]">{localizeRef(item.ref, lang)}</span>
              </div>
            )}
            {item.g && (
              <div className="text-[var(--mut)]">
                {lang === 'ur' ? 'درجہ:' : 'Grade:'}{' '}
                <span className="text-[var(--tx)]">{localizeHadithGrade(item.g, lang)}</span>
              </div>
            )}
            {(() => {
              const safeUrl = sanitizeHttpUrl(item.url);
              return safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--pri)] font-semibold pt-1 hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  sunnah.com
                </a>
              ) : null;
            })()}
          </div>
        )}
      </div>
    </div>
  );
};
