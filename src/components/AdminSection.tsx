import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  HeartHandshake,
  History,
  KeyRound,
  Layers,
  Lock,
  Megaphone,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { PRAYER_NAMES } from '../data/islamicData';
import {
  fetchAdminAuditLogs,
  fetchAdminSecurityGate,
  OWNER_ADMIN_EMAIL,
  recordAdminAuditLog,
  saveAdminSecurityGate,
  saveGlobalAppConfig,
  subscribeAdminAuditLogs,
  verifyAdminGatePassword,
} from '../firebase';
import type {
  AdminAuditLogEntry,
  AdminSecurityGateDoc,
  AppAdminControls,
  CustomBook,
  CustomPage,
  Lang,
  LiveConfig,
} from '../types/islam01';
import { triggerHaptic } from '../utils/haptics';
import {
  isValidGithubRepoSlug,
  safeJsonParse,
  sanitizeLiveConfig,
  summarizeConfigDiff,
} from '../utils/security';
import { getStore, setStore } from '../utils/storage';

interface AdminSectionProps {
  lang: Lang;
  isOwnerAdmin: boolean;
  ownerEmail?: string | null;
  ownerUid?: string | null;
  liveConfig: LiveConfig;
  onApplyPreview: (cfg: LiveConfig) => void;
  onBack: () => void;
  onToast?: (msg: string) => void;
}

type AdminTab =
  | 'controls'
  | 'announce'
  | 'prayer'
  | 'daily'
  | 'pages'
  | 'duas'
  | 'books'
  | 'profile'
  | 'logs'
  | 'security'
  | 'backup';

const ADMIN_GATE_SESSION_KEY = 'islam01_admin_gate_uid';

const DEFAULT_CONTROLS: AppAdminControls = {
  maintenanceMode: false,
  maintenanceUr: 'ایپ میں اپڈیٹ جاری ہے، براہِ کرم تھوڑی دیر بعد دوبارہ چیک کریں۔',
  maintenanceEn: 'App maintenance is in progress. Please check back shortly.',
  forceDefaultSkin: false,
  defaultLang: '',
  hijriOffset: 0,
  hidePrayer: false,
  hideQuran: false,
  hideHadith: false,
  hideIbadaat: false,
  hideDuas: false,
  hideQibla: false,
  hideKids: false,
  hideTools: false,
  hideRamadanBanner: false,
};

function buildInitialDraft(cfg: LiveConfig): LiveConfig {
  return {
    ...cfg,
    announce: { on: false, ur: '', en: '', link: '', ...cfg.announce },
    controls: { ...DEFAULT_CONTROLS, ...cfg.controls },
    prayerOff: {
      Fajr: 0,
      Sunrise: 0,
      Dhuhr: 0,
      Asr: 0,
      Maghrib: 0,
      Isha: 0,
      ...cfg.prayerOff,
    },
    daily: [...(cfg.daily || [])],
    pages: (cfg.pages || []).map((p) => ({
      ...p,
      blocks: [...(p.blocks || [])],
    })),
    books: (cfg.books || []).map((b) => ({
      ...b,
      chapters: [...(b.chapters || [])],
      hadith: [...(b.hadith || [])],
    })),
    duas: [...(cfg.duas || [])],
    duaCats: [...(cfg.duaCats || [])],
    tiles: [...(cfg.tiles || [])],
    profile: { ...cfg.profile },
  };
}

type AdminControlGroupId =
  | 'navigation'
  | 'maintenance'
  | 'prayerOffsets'
  | 'appearance'
  | 'announcement';

interface AdminToggleSwitchProps {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  statusText?: string;
  tone?: 'primary' | 'amber';
  compact?: boolean;
}

const AdminToggleSwitch: React.FC<AdminToggleSwitchProps> = ({
  id,
  checked,
  onChange,
  label,
  description,
  statusText,
  tone = 'primary',
  compact = false,
}) => {
  const trackActiveClass =
    tone === 'amber'
      ? 'bg-amber-500 border-amber-500'
      : 'bg-[var(--pri)] border-[var(--pri)]';

  return (
    <div
      onClick={() => {
        triggerHaptic('tap');
        onChange(!checked);
      }}
      className={`group flex items-center justify-between gap-3 rounded-2xl border transition-colors cursor-pointer select-none ${
        compact ? 'px-3.5 py-2.5 min-h-[54px]' : 'px-4 py-3 min-h-[58px]'
      } ${
        checked
          ? tone === 'amber'
            ? 'border-amber-500/40 bg-amber-500/8'
            : 'border-[var(--pri)]/35 bg-[var(--bg)]'
          : 'border-[var(--bd)] bg-[var(--bg)] hover:border-[var(--pri)]/45'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div id={`${id}-label`} className="text-xs sm:text-sm font-bold text-[var(--tx)] leading-snug">
          {label}
        </div>
        {description && (
          <div className="text-[11px] text-[var(--mut)] mt-0.5 leading-snug">
            {description}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {statusText && (
          <span
            className={`text-[11px] font-bold whitespace-nowrap ${
              checked
                ? tone === 'amber'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[var(--pri)]'
                : 'text-[var(--mut)]'
            }`}
          >
            {statusText}
          </span>
        )}
        <button
          type="button"
          id={id}
          role="switch"
          aria-checked={checked}
          aria-labelledby={`${id}-label`}
          onClick={(e) => {
            e.stopPropagation();
            triggerHaptic('tap');
            onChange(!checked);
          }}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)] ${
            checked
              ? trackActiveClass
              : 'bg-[var(--bd)]/70 border-[var(--bd)]'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
              checked
                ? 'ltr:translate-x-6 rtl:-translate-x-6'
                : 'ltr:translate-x-1 rtl:-translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );
};

interface CollapsibleAdminCardProps {
  id: AdminControlGroupId;
  isOpen: boolean;
  onToggle: (id: AdminControlGroupId) => void;
  icon: React.ReactNode;
  title: string;
  summary: string;
  tone?: 'default' | 'amber';
  shouldReduceMotion: boolean | null;
  children: React.ReactNode;
}

const CollapsibleAdminCard: React.FC<CollapsibleAdminCardProps> = ({
  id,
  isOpen,
  onToggle,
  icon,
  title,
  summary,
  tone = 'default',
  shouldReduceMotion,
  children,
}) => {
  const borderClass =
    tone === 'amber'
      ? isOpen
        ? 'border-amber-500/55 bg-amber-500/5 shadow-sm'
        : 'border-amber-500/35 bg-amber-500/5 hover:border-amber-500/60'
      : isOpen
        ? 'border-[var(--pri)]/50 bg-[var(--card)] shadow-sm'
        : 'border-[var(--bd)] bg-[var(--card)] hover:border-[var(--pri)]/45';

  const iconBoxClass =
    tone === 'amber'
      ? isOpen
        ? 'bg-amber-500 text-white'
        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
      : isOpen
        ? 'bg-[var(--pri)] text-[var(--on)]'
        : 'bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)]';

  return (
    <section className={`rounded-2xl border transition-colors overflow-hidden ${borderClass}`}>
      <button
        type="button"
        id={`admin-group-trigger-${id}`}
        aria-expanded={isOpen}
        aria-controls={`admin-group-panel-${id}`}
        onClick={() => {
          triggerHaptic('tap');
          onToggle(id);
        }}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-start min-h-[62px] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${iconBoxClass}`}>
            {icon}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[var(--tx)] truncate">{title}</h3>
            <p className="text-xs text-[var(--mut)] truncate tabular-nums mt-0.5">{summary}</p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[var(--mut)] shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[var(--pri)]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <motion.div
          id={`admin-group-panel-${id}`}
          role="region"
          aria-labelledby={`admin-group-trigger-${id}`}
          initial={shouldReduceMotion ? false : { opacity: 0.01, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="px-4 pb-4 pt-3 border-t border-[var(--bd)] space-y-3"
        >
          {children}
        </motion.div>
      )}
    </section>
  );
};

export const AdminSection: React.FC<AdminSectionProps> = ({
  lang,
  isOwnerAdmin,
  ownerEmail,
  ownerUid,
  liveConfig,
  onApplyPreview,
  onBack,
  onToast,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [tab, setTab] = useState<AdminTab>('controls');
  const [openGroups, setOpenGroups] = useState<Record<AdminControlGroupId, boolean>>({
    navigation: true,
    maintenance: true,
    prayerOffsets: false,
    appearance: false,
    announcement: false,
  });
  const [draft, setDraft] = useState<LiveConfig>(() => buildInitialDraft(liveConfig));
  const [jsonText, setJsonText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [publishingCloud, setPublishingCloud] = useState(false);

  // Firestore-backed Admin Password Gate state
  const [gateLoading, setGateLoading] = useState(true);
  const [gateDoc, setGateDoc] = useState<AdminSecurityGateDoc | null>(null);
  const [gateUnlocked, setGateUnlocked] = useState(false);
  const [gatePwInput, setGatePwInput] = useState('');
  const [gateShowPw, setGateShowPw] = useState(false);
  const [gateError, setGateError] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [setupPw, setSetupPw] = useState('');
  const [setupPwConfirm, setSetupPwConfirm] = useState('');
  const [setupHint, setSetupHint] = useState('');

  // Immutable Audit Logs state
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logFilter, setLogFilter] = useState<'all' | 'publish_config' | 'update_security_gate'>('all');

  // Optional GitHub mirror fallback state (session-only memory)
  const [token, setToken] = useState('');
  const [repo, setRepo] = useState(() => getStore('ghrepo') || 'islamzerone/Islam01');
  const [publishingGh, setPublishingGh] = useState(false);

  useEffect(() => {
    try {
      localStorage.removeItem('ghtk');
      localStorage.removeItem('adm');
    } catch {
      // ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    setJsonText(JSON.stringify(draft, null, 2));
  }, [draft, tab]);

  // Load Firestore Admin Gate status whenever owner session activates
  useEffect(() => {
    if (!isOwnerAdmin) {
      setGateLoading(false);
      setGateUnlocked(false);
      setGateDoc(null);
      return;
    }
    let cancelled = false;
    setGateLoading(true);
    setGateError('');
    fetchAdminSecurityGate()
      .then((docData) => {
        if (cancelled) return;
        setGateDoc(docData);
        let sessionOk = false;
        try {
          if (ownerUid && sessionStorage.getItem(ADMIN_GATE_SESSION_KEY) === ownerUid) {
            sessionOk = true;
          }
        } catch {
          // ignore
        }
        if (docData && !docData.enabled && docData.passwordHash) {
          setGateUnlocked(true);
        } else {
          setGateUnlocked(Boolean(docData && docData.passwordHash && sessionOk));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setGateError(err instanceof Error ? err.message : 'Failed to load Admin Gate from Firestore.');
      })
      .finally(() => {
        if (!cancelled) setGateLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOwnerAdmin, ownerUid]);

  // Subscribe to audit logs only AFTER Owner + Admin Password Gate are unlocked
  useEffect(() => {
    if (!isOwnerAdmin || !gateUnlocked) {
      setAuditLogs([]);
      return;
    }
    setLogsLoading(true);
    const unsub = subscribeAdminAuditLogs((items) => {
      setAuditLogs(items);
      setLogsLoading(false);
    }, 50);
    return () => unsub();
  }, [isOwnerAdmin, gateUnlocked]);

  if (!isOwnerAdmin) {
    return (
      <div className="rounded-3xl border border-red-500/30 bg-[var(--card)] p-6 text-center space-y-3 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-bold text-lg text-[var(--tx)]">
          {lang === 'ur' ? 'ایڈمن رسائی بند ہے' : 'Owner Admin Access Restricted'}
        </h2>
        <p className="text-xs text-[var(--mut)] max-w-sm mx-auto leading-relaxed">
          {lang === 'ur'
            ? 'یہ کنٹرول پینل صرف تصدیق شدہ ایپ مالک (Owner Account) کے لیے مخصوص ہے۔'
            : 'This Admin Control Panel is strictly locked to the verified app owner account.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[42px]"
        >
          {lang === 'ur' ? 'واپس جائیں' : 'Go Back'}
        </button>
      </div>
    );
  }

  const handleUnlockGate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gateDoc) return;
    setGateBusy(true);
    setGateError('');
    try {
      const ok = await verifyAdminGatePassword(gatePwInput.trim(), gateDoc);
      if (!ok) {
        triggerHaptic('tap');
        setGateError(
          lang === 'ur'
            ? 'غلط ایڈمن پاسورڈ — دوبارہ کوشش کریں۔'
            : 'Incorrect Admin Gate password. Access denied.'
        );
        return;
      }
      triggerHaptic('milestone');
      try {
        if (ownerUid) sessionStorage.setItem(ADMIN_GATE_SESSION_KEY, ownerUid);
      } catch {
        // ignore
      }
      setGatePwInput('');
      setGateUnlocked(true);
      onToast?.(lang === 'ur' ? 'ایڈمن کنٹرول سینٹر کھل گیا' : 'Admin Gate unlocked');
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Verification error');
    } finally {
      setGateBusy(false);
    }
  };

  const handleSaveNewGatePassword = async (
    newPassword: string,
    confirmPassword: string,
    hint: string,
    enabled = true
  ) => {
    setGateError('');
    const pw = newPassword.trim();
    if (pw.length < 6) {
      setGateError(
        lang === 'ur'
          ? 'پاسورڈ کم از کم ۶ حروف کا ہونا ضروری ہے۔'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }
    if (pw !== confirmPassword.trim()) {
      setGateError(
        lang === 'ur'
          ? 'دونوں پاسورڈ آپس میں نہیں ملتے۔'
          : 'Passwords do not match.'
      );
      return;
    }
    setGateBusy(true);
    try {
      const savedGate = await saveAdminSecurityGate(pw, hint, enabled);
      await recordAdminAuditLog({
        action: 'update_security_gate',
        changedSections: ['security'],
        summary: gateDoc
          ? `Admin Gate password rotated (${enabled ? 'Gate Enabled' : 'Gate Disabled'})`
          : 'Initial Firestore Admin Gate password configured',
        fallbackConfig: draft,
      });
      setGateDoc(savedGate);
      try {
        if (ownerUid) sessionStorage.setItem(ADMIN_GATE_SESSION_KEY, ownerUid);
      } catch {
        // ignore
      }
      setSetupPw('');
      setSetupPwConfirm('');
      setSetupHint('');
      setGateUnlocked(true);
      triggerHaptic('milestone');
      const okMsg =
        lang === 'ur'
          ? 'ایڈمن پاسورڈ Firestore میں محفوظ ہو گیا۔'
          : 'Admin Gate password saved in Firestore.';
      setStatusMsg(okMsg);
      onToast?.(okMsg);
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Could not save Admin password.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleLockGateNow = () => {
    triggerHaptic('tap');
    try {
      sessionStorage.removeItem(ADMIN_GATE_SESSION_KEY);
    } catch {
      // ignore
    }
    setGateUnlocked(false);
    setGatePwInput('');
    onToast?.(lang === 'ur' ? 'ایڈمن پینل لاک کر دیا گیا' : 'Admin Control Center locked');
  };

  if (gateLoading) {
    return (
      <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-8 text-center space-y-3 shadow-sm max-w-md mx-auto my-6">
        <div className="w-12 h-12 rounded-2xl bg-[var(--pri-soft)] text-[var(--pri)] flex items-center justify-center mx-auto animate-pulse">
          <KeyRound className="w-6 h-6" />
        </div>
        <h2 className="font-bold text-base text-[var(--tx)]">
          {lang === 'ur' ? 'سیکیورٹی گیٹ چیک ہو رہا ہے…' : 'Checking Firestore Security Gate…'}
        </h2>
      </div>
    );
  }

  if (!gateUnlocked) {
    const needsFirstSetup = !gateDoc || !gateDoc.passwordHash;
    return (
      <div className="max-w-md mx-auto my-4 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
        >
          {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {lang === 'ur' ? 'واپس' : 'Back'}
        </button>

        <div className="rounded-3xl border border-[var(--pri)]/30 bg-[var(--card)] p-6 space-y-4 shadow-md">
          <div className="w-14 h-14 rounded-2xl bg-[var(--pri-soft)] text-[var(--pri)] flex items-center justify-center mx-auto">
            {needsFirstSetup ? <KeyRound className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
          </div>

          <div className="text-center space-y-1">
            <span
              dir="ltr"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold"
            >
              <ShieldCheck className="w-3 h-3" />
              {ownerEmail || OWNER_ADMIN_EMAIL}
            </span>
            <h2 className="font-bold text-lg text-[var(--tx)] pt-1">
              {needsFirstSetup
                ? lang === 'ur'
                  ? 'ایڈمن پاسورڈ سیٹ کریں'
                  : 'Set Admin Gate Password'
                : lang === 'ur'
                  ? 'ایڈمن پاسورڈ درج کریں'
                  : 'Protected Admin Gate'}
            </h2>
            <p className="text-xs text-[var(--mut)] leading-relaxed">
              {needsFirstSetup
                ? lang === 'ur'
                  ? 'اپنے ایڈمن پینل کی دوہری حفاظت کے لیے ایک خفیہ پاسورڈ مقرر کریں جو Firestore میں محفوظ رہے گا۔'
                  : 'Create an owner-only Admin Gate password stored salted & hashed in Firestore to protect administrative tools.'
                : lang === 'ur'
                  ? 'ایڈمن ٹولز کھولنے کے لیے اپنا Firestore ایڈمن پاسورڈ درج کریں۔'
                  : 'Enter your Firestore-configured Admin Gate password to unlock live app controls.'}
            </p>
          </div>

          {needsFirstSetup ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSaveNewGatePassword(setupPw, setupPwConfirm, setupHint, true);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'نیا ایڈمن پاسورڈ (کم از کم ۶ حروف)' : 'New Admin Password (min 6 chars)'}
                </label>
                <div className="relative">
                  <input
                    type={gateShowPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={setupPw}
                    onChange={(e) => setSetupPw(e.target.value)}
                    placeholder="••••••"
                    dir="ltr"
                    className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3.5 py-2.5 pe-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setGateShowPw((s) => !s)}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--mut)] p-1"
                    aria-label="Toggle password visibility"
                  >
                    {gateShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'پاسورڈ کی تصدیق کریں' : 'Confirm Admin Password'}
                </label>
                <input
                  type={gateShowPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={setupPwConfirm}
                  onChange={(e) => setSetupPwConfirm(e.target.value)}
                  placeholder="••••••"
                  dir="ltr"
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'یاددہانی اشارہ (اختیاری)' : 'Password Hint (optional)'}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={setupHint}
                  onChange={(e) => setSetupHint(e.target.value)}
                  placeholder={lang === 'ur' ? 'مثلاً میرا ذاتی پن' : 'e.g. Personal studio key'}
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              {gateError && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
                  {gateError}
                </div>
              )}

              <button
                type="submit"
                disabled={gateBusy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--pri)] text-[var(--on)] text-sm font-bold min-h-[46px] disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {gateBusy
                    ? lang === 'ur'
                      ? 'محفوظ ہو رہا ہے...'
                      : 'Saving to Firestore...'
                    : lang === 'ur'
                      ? 'پاسورڈ محفوظ کریں اور کھولیں'
                      : 'Save Gate Password & Unlock'}
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlockGate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'ایڈمن پاسورڈ' : 'Admin Password'}
                </label>
                <div className="relative">
                  <input
                    type={gateShowPw ? 'text' : 'password'}
                    required
                    autoFocus
                    value={gatePwInput}
                    onChange={(e) => setGatePwInput(e.target.value)}
                    placeholder="••••••"
                    dir="ltr"
                    className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3.5 py-2.5 pe-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setGateShowPw((s) => !s)}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--mut)] p-1"
                    aria-label="Toggle password visibility"
                  >
                    {gateShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {gateDoc.hint && (
                  <p className="text-[11px] text-[var(--mut)] mt-1">
                    {lang === 'ur' ? `اشارہ: ${gateDoc.hint}` : `Hint: ${gateDoc.hint}`}
                  </p>
                )}
              </div>

              {gateError && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
                  {gateError}
                </div>
              )}

              <button
                type="submit"
                disabled={gateBusy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--pri)] text-[var(--on)] text-sm font-bold min-h-[46px] disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {gateBusy
                    ? lang === 'ur'
                      ? 'تصدیق ہو رہی ہے...'
                      : 'Verifying...'
                    : lang === 'ur'
                      ? 'ایڈمن پینل کھولیں'
                      : 'Unlock Admin Tools'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const updateControls = (patch: Partial<AppAdminControls>) => {
    setDraft((d) => ({
      ...d,
      controls: { ...DEFAULT_CONTROLS, ...d.controls, ...patch },
    }));
  };

  const handlePreview = () => {
    triggerHaptic('tap');
    const sanitizedDraft = sanitizeLiveConfig(draft);
    onApplyPreview(sanitizedDraft);
    const msg =
      lang === 'ur'
        ? 'پریویو اس ڈیوائس پر لگ گیا! سب یوزرز کے لیے "Publish Live to All Users" دبائیں۔'
        : 'Preview applied locally! Click "Publish Live to All Users" to push to all users.';
    setStatusMsg(msg);
    onToast?.(msg);
  };

  const handleResetFromLive = () => {
    triggerHaptic('tap');
    setDraft(buildInitialDraft(liveConfig));
    const msg =
      lang === 'ur' ? 'موجودہ لائیو سیٹنگز دوبارہ لوڈ ہو گئیں۔' : 'Reset draft to current live config.';
    setStatusMsg(msg);
    onToast?.(msg);
  };

  const handlePublishCloud = async () => {
    triggerHaptic('tap');
    setPublishingCloud(true);
    setStatusMsg(
      lang === 'ur'
        ? 'تمام یوزرز کے لیے Cloud پر اپڈیٹ محفوظ ہو رہا ہے…'
        : 'Publishing live configuration to Cloud Firestore…'
    );
    try {
      const diff = summarizeConfigDiff(liveConfig, draft);
      const saved = await saveGlobalAppConfig(draft);
      await recordAdminAuditLog({
        action: 'publish_config',
        changedSections: diff.changedSections,
        summary: diff.summary,
        fallbackConfig: saved,
      });
      setStore('cfg', JSON.stringify(saved));
      onApplyPreview(saved);
      setDraft(buildInitialDraft(saved));
      const okMsg =
        lang === 'ur'
          ? 'کامیابی! تبدیلی لائیو ہو گئی اور آڈٹ لاگ میں ریکارڈ کر لی گئی ہے۔'
          : 'Published live & logged to Audit Trail! All installed apps sync in real time.';
      setStatusMsg(okMsg);
      onToast?.(okMsg);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setStatusMsg(errMsg);
      onToast?.(lang === 'ur' ? 'کلاؤڈ پبلش میں خرابی' : 'Cloud publish failed');
    } finally {
      setPublishingCloud(false);
    }
  };

  const handlePublishGitHub = async () => {
    const tk = token.trim();
    const rp = repo.trim() || 'islamzerone/Islam01';
    if (!isValidGithubRepoSlug(rp)) {
      setStatusMsg(
        lang === 'ur'
          ? 'درست GitHub repository نام درج کریں (مثلاً owner/repo)۔'
          : 'Enter a valid GitHub repository slug (owner/repo).'
      );
      return;
    }
    setStore('ghrepo', rp);
    if (!tk) {
      setStatusMsg(lang === 'ur' ? 'پہلے GitHub token لکھیں۔' : 'Enter GitHub token first.');
      return;
    }

    setPublishingGh(true);
    setStatusMsg(lang === 'ur' ? 'GitHub پر اپلوڈ ہو رہا ہے…' : 'Pushing to GitHub…');

    try {
      const api = `https://api.github.com/repos/${rp}/contents/content.json`;
      const headers = {
        Authorization: `Bearer ${tk}`,
        Accept: 'application/vnd.github+json',
      };
      let sha: string | undefined;
      const getRes = await fetch(api, { headers });
      if (getRes.ok) {
        sha = (await getRes.json()).sha;
      } else if (getRes.status === 401 || getRes.status === 403) {
        throw new Error('Invalid token or missing Contents (Read & Write) permission.');
      }

      const payload: LiveConfig = {
        ...sanitizeLiveConfig(draft),
        updated: new Date().toISOString(),
      };

      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload, null, 2))));
      const putRes = await fetch(api, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Owner admin update ${payload.updated}`,
          content: encoded,
          ...(sha ? { sha } : {}),
        }),
      });
      if (!putRes.ok) {
        const errJson = await putRes.json().catch(() => ({}));
        throw new Error(`GitHub push failed (${putRes.status}): ${errJson.message || ''}`);
      }
      setStatusMsg(
        lang === 'ur'
          ? 'GitHub content.json بھی اپڈیٹ ہو گیا!'
          : 'GitHub content.json updated!'
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setPublishingGh(false);
    }
  };

  const handleDownloadJson = () => {
    const payload: LiveConfig = {
      ...sanitizeLiveConfig(draft),
      updated: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'content.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onToast?.(lang === 'ur' ? 'content.json ڈاؤن لوڈ ہو گئی' : 'content.json downloaded');
  };

  const tabs: { id: AdminTab; labelUr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'controls', labelUr: 'کنٹرولز', labelEn: 'Controls', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'announce', labelUr: 'اعلان', labelEn: 'Announce', icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'prayer', labelUr: 'نماز اوقات', labelEn: 'Prayer', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'daily', labelUr: 'روزانہ حدیث', labelEn: 'Daily Hadith', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'pages', labelUr: 'صفحات', labelEn: 'Pages', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'duas', labelUr: 'دعائیں', labelEn: 'Duas', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
    { id: 'books', labelUr: 'کتبِ حدیث', labelEn: 'Books', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'profile', labelUr: 'پروفائل', labelEn: 'Profile', icon: <UserCheck className="w-3.5 h-3.5" /> },
    { id: 'logs', labelUr: 'آڈٹ لاگز', labelEn: 'Audit Log', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'security', labelUr: 'پاسورڈ گیٹ', labelEn: 'Security Gate', icon: <KeyRound className="w-3.5 h-3.5" /> },
    { id: 'backup', labelUr: 'بیک اپ', labelEn: 'Backup', icon: <Download className="w-3.5 h-3.5" /> },
  ];

  const controls = { ...DEFAULT_CONTROLS, ...draft.controls };
  const filteredLogs = auditLogs.filter((entry) =>
    logFilter === 'all' ? true : entry.action === logFilter
  );

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
        >
          {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {lang === 'ur' ? 'واپس' : 'Back'}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLockGateNow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-bold text-[var(--tx)] hover:border-amber-500/50 min-h-[36px]"
          >
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            <span>{lang === 'ur' ? 'لاک کریں' : 'Lock Gate'}</span>
          </button>

          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Owner Only</span>
          </span>
        </div>
      </div>

      {/* Owner Header Card */}
      <div className="rounded-3xl border border-[var(--pri)]/25 bg-[var(--card)] p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-lg sm:text-xl text-[var(--tx)] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[var(--pri)] shrink-0" />
              <span>
                {lang === 'ur' ? 'ایڈمن کنٹرول سینٹر' : 'Owner Admin Control Center'}
              </span>
            </h2>
            <p className="text-xs text-[var(--mut)] mt-1 leading-relaxed">
              {lang === 'ur'
                ? 'یہ پینل صرف آپ کے تصدیق شدہ اکاؤنٹ پر کھلتا ہے۔ یہاں سے کی گئی ہر تبدیلی تمام انسٹال شدہ ایپس پر فوراً لائیو اپڈیٹ ہو جاتی ہے۔'
                : 'Visible strictly to your verified owner account. Every change published here syncs in real time to all installed users.'}
            </p>
          </div>
          <div className="text-end text-[11px] text-[var(--mut)] space-y-0.5" dir="ltr">
            <div className="font-semibold text-[var(--tx)]">{ownerEmail || OWNER_ADMIN_EMAIL}</div>
            {draft.updated && (
              <div>Last synced: {new Date(draft.updated).toLocaleString()}</div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            disabled={publishingCloud}
            onClick={handlePublishCloud}
            className="sm:col-span-2 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[var(--pri)] text-[var(--on)] text-sm font-bold shadow-sm hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-50 min-h-[46px]"
          >
            <CloudUpload className="w-4 h-4 shrink-0" />
            <span>
              {publishingCloud
                ? lang === 'ur'
                  ? 'لائیو محفوظ ہو رہا ہے...'
                  : 'Publishing Live...'
                : lang === 'ur'
                  ? 'سب یوزرز کے لیے لائیو پبلش کریں'
                  : 'Publish Live to All Users'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)]/50 min-h-[46px]"
            >
              <Eye className="w-3.5 h-3.5 text-[var(--pri)]" />
              <span>{lang === 'ur' ? 'پریویو' : 'Preview'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetFromLive}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)]/50 min-h-[46px]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--mut)]" />
              <span>{lang === 'ur' ? 'ری سیٹ' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-[var(--pri)]/25 bg-[var(--pri-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--tx)]">
            <CheckCircle2 className="w-4 h-4 text-[var(--pri)] shrink-0 mt-0.5" />
            <span className="whitespace-pre-wrap">{statusMsg}</span>
          </div>
        )}
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold min-h-[38px] transition-colors ${
                active
                  ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)] shadow-sm'
                  : 'border-[var(--bd)] bg-[var(--card)] text-[var(--tx)] hover:border-[var(--pri)]/45'
              }`}
            >
              {t.icon}
              <span>{lang === 'ur' ? t.labelUr : t.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Editor Panel */}
      <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-4 shadow-sm">
        {/* 1. CONTROLS & VISIBILITY — GROUPED COLLAPSIBLE CARDS */}
        {tab === 'controls' && (() => {
          const navItems: {
            key:
              | 'hidePrayer'
              | 'hideQibla'
              | 'hideQuran'
              | 'hideHadith'
              | 'hideIbadaat'
              | 'hideDuas'
              | 'hideTools'
              | 'hideKids'
              | 'hideRamadanBanner';
            enLabel: string;
            urLabel: string;
            enDesc: string;
            urDesc: string;
          }[] = [
            {
              key: 'hidePrayer',
              enLabel: 'Prayer Times Section',
              urLabel: 'نماز کے اوقات',
              enDesc: 'Global prayer schedule, countdown & alerts',
              urDesc: 'نماز کا شیڈول، اگلی نماز کا ٹائمر اور الرٹس',
            },
            {
              key: 'hideQibla',
              enLabel: 'Qibla Compass & Map',
              urLabel: 'قبلہ کمپاس اور نقشہ',
              enDesc: 'Live Qibla direction needle & Kaaba line',
              urDesc: 'لائیو قبلہ رخ کمپاس اور نقشہ لائن',
            },
            {
              key: 'hideQuran',
              enLabel: 'Quran Reader & Audio',
              urLabel: 'قرآنِ پاک اور تلاوت',
              enDesc: '114 Surahs, translations & reciters',
              urDesc: '۱۱۴ سورتیں، تراجم اور قاری آڈیو',
            },
            {
              key: 'hideHadith',
              enLabel: 'Hadith Collections',
              urLabel: 'احادیثِ مبارکہ',
              enDesc: 'Hadith books, theme filters & share cards',
              urDesc: 'کتبِ حدیث، موضوعاتی فلٹرز اور شیئر کارڈز',
            },
            {
              key: 'hideIbadaat',
              enLabel: 'Worship & Guides',
              urLabel: 'عبادات اور مسائل',
              enDesc: 'Prayer guide, Wudu, Janaza, Kalimas & Qaida',
              urDesc: 'نماز، وضو، جنازہ، کلمے اور نورانی قاعدہ',
            },
            {
              key: 'hideDuas',
              enLabel: 'Home Daily Dua Widget',
              urLabel: 'ہوم روزانہ دعا کارڈ',
              enDesc: 'Featured Masnoon Dua card on Home tab',
              urDesc: 'ہوم اسکرین پر مسنون دعا کا کارڈ',
            },
            {
              key: 'hideTools',
              enLabel: 'Calendar & Tasbeeh',
              urLabel: 'ہجری کیلنڈر اور تسبیح',
              enDesc: 'Islamic calendar dates & digital Tasbeeh',
              urDesc: 'ہجری کیلنڈر اور ڈیجیٹل تسبیح کاؤنٹر',
            },
            {
              key: 'hideKids',
              enLabel: 'Kids Learning Mode',
              urLabel: 'بچوں کا تعلیمی موڈ',
              enDesc: 'Child-friendly stories & learning switch',
              urDesc: 'بچوں کے لیے کہانیاں اور سیکھنے کا موڈ',
            },
            {
              key: 'hideRamadanBanner',
              enLabel: 'Ramadan Countdown',
              urLabel: 'رمضان کاؤنٹ ڈاؤن',
              enDesc: 'Seasonal Ramadan banner on Home',
              urDesc: 'ہوم پیج پر رمضان کاؤنٹ ڈاؤن بینر',
            },
          ];

          const hiddenItems = navItems.filter((item) => Boolean(controls[item.key]));
          const navSummary =
            hiddenItems.length === 0
              ? lang === 'ur'
                ? `تمام ${navItems.length} سیکشنز ظاہر ہیں`
                : `All ${navItems.length} sections visible`
              : lang === 'ur'
                ? `${hiddenItems.length} چھپے ہوئے · ${hiddenItems
                    .slice(0, 2)
                    .map((i) => i.urLabel)
                    .join('، ')}`
                : `${hiddenItems.length} hidden · ${hiddenItems
                    .slice(0, 2)
                    .map((i) => i.enLabel.replace(' Section', ''))
                    .join(', ')}${hiddenItems.length > 2 ? '…' : ''}`;

          const maintenanceSummary = controls.maintenanceMode
            ? lang === 'ur'
              ? 'فعال · عام یوزرز کے لیے ایپ بند ہے'
              : 'Active · Public access paused'
            : lang === 'ur'
              ? 'غیر فعال · ایپ آن لائن ہے'
              : 'Inactive · App online for all users';

          const activeOffsets = PRAYER_NAMES.filter(
            ({ key }) => Number(draft.prayerOff?.[key] ?? 0) !== 0
          );
          const prayerOffsetsSummary =
            activeOffsets.length === 0
              ? lang === 'ur'
                ? 'تمام اوقات ۰ منٹ پر ہیں'
                : 'All prayers at 0m offset'
              : activeOffsets
                  .slice(0, 3)
                  .map(({ key, en, ur }) => {
                    const val = Number(draft.prayerOff?.[key] ?? 0);
                    return `${lang === 'ur' ? ur : en} ${val > 0 ? `+${val}` : val}m`;
                  })
                  .join(' · ') + (activeOffsets.length > 3 ? '…' : '');

          const skinNameMap: Record<string, string> = {
            '': 'Emerald',
            sapphire: 'Sapphire',
            midnight: 'Midnight Gold',
            amethyst: 'Amethyst',
          };
          const langLabel =
            controls.defaultLang === 'ur'
              ? 'Urdu'
              : controls.defaultLang === 'en'
                ? 'English'
                : lang === 'ur'
                  ? 'خودکار'
                  : 'Auto';
          const hijriVal = controls.hijriOffset ?? 0;
          const appearanceSummary = [
            skinNameMap[draft.skin || ''] || 'Emerald',
            controls.forceDefaultSkin ? (lang === 'ur' ? 'لازمی تھیم' : 'Forced') : null,
            langLabel,
            `Hijri ${hijriVal > 0 ? `+${hijriVal}` : hijriVal}d`,
          ]
            .filter(Boolean)
            .join(' · ');

          const announcementSummary = draft.announce?.on
            ? draft.announce?.en || draft.announce?.ur
              ? `${lang === 'ur' ? 'چالو' : 'Live'} · ${(lang === 'ur' ? draft.announce.ur || draft.announce.en : draft.announce.en || draft.announce.ur) || ''}`
              : lang === 'ur'
                ? 'چالو · متن خالی ہے'
                : 'Live · No message text yet'
            : lang === 'ur'
              ? 'بند ہے'
              : 'Hidden';

          const allOpen = Object.values(openGroups).every(Boolean);
          const toggleGroup = (id: AdminControlGroupId) =>
            setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
          const setAllGroups = (open: boolean) =>
            setOpenGroups({
              navigation: open,
              maintenance: open,
              prayerOffsets: open,
              appearance: open,
              announcement: open,
            });

          const adjustPrayerOffset = (
            prayerKey: (typeof PRAYER_NAMES)[number]['key'],
            nextValue: number
          ) => {
            const clamped = Math.max(-120, Math.min(120, Math.trunc(nextValue) || 0));
            setDraft((d) => ({
              ...d,
              prayerOff: { ...d.prayerOff, [prayerKey]: clamped },
            }));
          };

          return (
            <div className="space-y-3">
              {/* Group Controls Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <p className="text-xs text-[var(--mut)]">
                  {lang === 'ur'
                    ? 'ترتیب وار گروپس کھول کر ٹوگلز اور عالمی سیٹنگز تبدیل کریں۔'
                    : 'Expand any card below to adjust global switches, offsets & defaults.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    setAllGroups(!allOpen);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold text-[var(--tx)] hover:border-[var(--pri)]/50 min-h-[36px]"
                >
                  <span>
                    {allOpen
                      ? lang === 'ur'
                        ? 'سب بند کریں'
                        : 'Collapse All'
                      : lang === 'ur'
                        ? 'سب کھولیں'
                        : 'Expand All'}
                  </span>
                </button>
              </div>

              {/* Card 1: Navigation Toggles */}
              <CollapsibleAdminCard
                id="navigation"
                isOpen={openGroups.navigation}
                onToggle={toggleGroup}
                icon={<Compass className="w-4 h-4" />}
                title={lang === 'ur' ? 'نیویگیشن اور سیکشن ٹوگلز' : 'Navigation Toggles'}
                summary={navSummary}
                shouldReduceMotion={shouldReduceMotion}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[var(--mut)]">
                    {lang === 'ur'
                      ? 'کسی بھی سیکشن کو آن کر کے سب یوزرز کو دکھائیں یا آف کر کے عالمی سطح پر چھپائیں۔'
                      : 'Toggle sections ON to show globally or OFF to hide across every user device.'}
                  </p>
                  {hiddenItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('tap');
                        updateControls({
                          hidePrayer: false,
                          hideQibla: false,
                          hideQuran: false,
                          hideHadith: false,
                          hideIbadaat: false,
                          hideDuas: false,
                          hideTools: false,
                          hideKids: false,
                          hideRamadanBanner: false,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[var(--pri)]/35 bg-[var(--pri-soft)] text-[var(--pri)] text-[11px] font-bold shrink-0"
                    >
                      {lang === 'ur' ? 'سب دکھائیں' : 'Show All'}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {navItems.map((item) => {
                    const isVisible = !controls[item.key];
                    return (
                      <AdminToggleSwitch
                        key={item.key}
                        id={`nav-toggle-${item.key}`}
                        compact
                        checked={isVisible}
                        onChange={(nextVisible) => updateControls({ [item.key]: !nextVisible })}
                        label={lang === 'ur' ? item.urLabel : item.enLabel}
                        description={lang === 'ur' ? item.urDesc : item.enDesc}
                        statusText={
                          isVisible
                            ? lang === 'ur'
                              ? 'ظاہر'
                              : 'Visible'
                            : lang === 'ur'
                              ? 'چھپا'
                              : 'Hidden'
                        }
                      />
                    );
                  })}
                </div>
              </CollapsibleAdminCard>

              {/* Card 2: Maintenance Settings */}
              <CollapsibleAdminCard
                id="maintenance"
                isOpen={openGroups.maintenance}
                onToggle={toggleGroup}
                icon={<Wrench className="w-4 h-4" />}
                title={lang === 'ur' ? 'مینٹیننس موڈ سیٹنگز' : 'Maintenance Settings'}
                summary={maintenanceSummary}
                tone={controls.maintenanceMode ? 'amber' : 'default'}
                shouldReduceMotion={shouldReduceMotion}
              >
                <AdminToggleSwitch
                  id="toggle-maintenance-mode"
                  tone="amber"
                  checked={!!controls.maintenanceMode}
                  onChange={(next) => updateControls({ maintenanceMode: next })}
                  label={lang === 'ur' ? 'مینٹیننس موڈ چالو کریں' : 'Enable Maintenance Mode'}
                  description={
                    lang === 'ur'
                      ? 'آن کرنے پر عام یوزرز کو صرف مینٹیننس پیغام نظر آئے گا، جبکہ آپ کا ایڈمن اکاؤنٹ کھلا رہے گا۔'
                      : 'Pauses public app access with your custom notice while keeping your owner account unlocked.'
                  }
                  statusText={
                    controls.maintenanceMode
                      ? lang === 'ur'
                        ? 'فعال'
                        : 'Active'
                      : lang === 'ur'
                        ? 'بند'
                        : 'Off'
                  }
                />

                {controls.maintenanceMode && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--mut)] mb-1">
                        {lang === 'ur' ? 'اردو پیغام' : 'Urdu Notice'}
                      </label>
                      <textarea
                        rows={2}
                        value={controls.maintenanceUr || ''}
                        onChange={(e) => updateControls({ maintenanceUr: e.target.value })}
                        className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--mut)] mb-1">
                        {lang === 'ur' ? 'انگریزی پیغام' : 'English Notice'}
                      </label>
                      <textarea
                        rows={2}
                        value={controls.maintenanceEn || ''}
                        onChange={(e) => updateControls({ maintenanceEn: e.target.value })}
                        className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--tx)]"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}
              </CollapsibleAdminCard>

              {/* Card 3: Prayer Offsets */}
              <CollapsibleAdminCard
                id="prayerOffsets"
                isOpen={openGroups.prayerOffsets}
                onToggle={toggleGroup}
                icon={<Clock className="w-4 h-4" />}
                title={lang === 'ur' ? 'نماز کے اوقات کا فرق (Prayer Offsets)' : 'Prayer Offsets'}
                summary={prayerOffsetsSummary}
                shouldReduceMotion={shouldReduceMotion}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[var(--mut)]">
                    {lang === 'ur'
                      ? 'ہر نماز کے وقت میں منٹ (-120 سے +120) عالمی سطح پر تبدیل کریں۔'
                      : 'Adjust global minute offsets (-120 to +120 min) for every prayer time.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      setDraft((d) => ({
                        ...d,
                        prayerOff: {
                          Fajr: 0,
                          Sunrise: 0,
                          Dhuhr: 0,
                          Asr: 0,
                          Maghrib: 0,
                          Isha: 0,
                        },
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[var(--bd)] bg-[var(--bg)] text-[11px] font-bold text-[var(--tx)] hover:border-[var(--pri)]/50"
                  >
                    {lang === 'ur' ? 'سب 0 کریں' : 'Reset All'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {PRAYER_NAMES.map(({ key, en, ur }) => {
                    const currentVal = Number(draft.prayerOff?.[key] ?? 0);
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--tx)]">
                            {lang === 'ur' ? `${ur} · ${en}` : en}
                          </span>
                          <span
                            dir="ltr"
                            className={`text-[11px] font-bold tabular-nums ${
                              currentVal === 0 ? 'text-[var(--mut)]' : 'text-[var(--pri)]'
                            }`}
                          >
                            {currentVal > 0 ? `+${currentVal}m` : `${currentVal}m`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5" dir="ltr">
                          <button
                            type="button"
                            aria-label={`Decrease ${en} offset`}
                            onClick={() => {
                              triggerHaptic('tap');
                              adjustPrayerOffset(key, currentVal - 1);
                            }}
                            className="w-9 h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] text-sm font-bold text-[var(--tx)] hover:border-[var(--pri)] shrink-0"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={-120}
                            max={120}
                            value={currentVal}
                            onChange={(e) => adjustPrayerOffset(key, Number(e.target.value))}
                            className="w-full min-w-0 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2 py-1.5 text-center text-sm font-bold tabular-nums text-[var(--tx)]"
                          />
                          <button
                            type="button"
                            aria-label={`Increase ${en} offset`}
                            onClick={() => {
                              triggerHaptic('tap');
                              adjustPrayerOffset(key, currentVal + 1);
                            }}
                            className="w-9 h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] text-sm font-bold text-[var(--tx)] hover:border-[var(--pri)] shrink-0"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CollapsibleAdminCard>

              {/* Card 4: Appearance & Global Defaults */}
              <CollapsibleAdminCard
                id="appearance"
                isOpen={openGroups.appearance}
                onToggle={toggleGroup}
                icon={<Palette className="w-4 h-4" />}
                title={lang === 'ur' ? 'تھیم، زبان اور ہجری تاریخ' : 'Appearance & Global Defaults'}
                summary={appearanceSummary}
                shouldReduceMotion={shouldReduceMotion}
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                      {lang === 'ur' ? 'ایپ تھیم رنگ (Skin)' : 'App Theme Skin'}
                    </label>
                    <select
                      value={draft.skin || ''}
                      onChange={(e) => setDraft((d) => ({ ...d, skin: e.target.value }))}
                      className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--tx)]"
                    >
                      <option value="">Emerald (Default)</option>
                      <option value="sapphire">Royal Sapphire</option>
                      <option value="midnight">Midnight Gold</option>
                      <option value="amethyst">Amethyst Royal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                      {lang === 'ur' ? 'نئے یوزرز کی زبان' : 'Default New-User Language'}
                    </label>
                    <select
                      value={controls.defaultLang || ''}
                      onChange={(e) =>
                        updateControls({
                          defaultLang: (e.target.value as '' | 'ur' | 'en') || '',
                        })
                      }
                      className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--tx)]"
                    >
                      <option value="">Auto (Urdu Default)</option>
                      <option value="ur">Urdu (اردو)</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                      {lang === 'ur' ? 'عالمی ہجری تاریخ فرق' : 'Global Hijri Day Offset'}
                    </label>
                    <div
                      className="flex items-center gap-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-1"
                      dir="ltr"
                    >
                      {[-3, -2, -1, 0, 1, 2, 3].map((v) => {
                        const active = (controls.hijriOffset ?? 0) === v;
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() => {
                              triggerHaptic('tap');
                              updateControls({ hijriOffset: v });
                            }}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              active
                                ? 'bg-[var(--pri)] text-[var(--on)]'
                                : 'text-[var(--mut)] hover:text-[var(--tx)]'
                            }`}
                          >
                            {v > 0 ? `+${v}` : v}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <AdminToggleSwitch
                  id="toggle-force-skin"
                  checked={!!controls.forceDefaultSkin}
                  onChange={(next) => updateControls({ forceDefaultSkin: next })}
                  label={
                    lang === 'ur'
                      ? 'سب یوزرز پر یہی تھیم لاگو کریں'
                      : 'Force Theme Skin for All Users'
                  }
                  description={
                    lang === 'ur'
                      ? 'آن ہونے پر ہر صارف کو اوپر منتخب کیا گیا رنگ نظر آئے گا۔'
                      : 'Overrides individual user skin selection with your chosen global skin.'
                  }
                  statusText={
                    controls.forceDefaultSkin
                      ? lang === 'ur'
                        ? 'لاگو'
                        : 'Forced'
                      : lang === 'ur'
                        ? 'اختیاری'
                        : 'Optional'
                  }
                />
              </CollapsibleAdminCard>

              {/* Card 5: Live Announcement Banner */}
              <CollapsibleAdminCard
                id="announcement"
                isOpen={openGroups.announcement}
                onToggle={toggleGroup}
                icon={<Megaphone className="w-4 h-4" />}
                title={lang === 'ur' ? 'لائیو اعلان بینر' : 'Live Announcement Banner'}
                summary={announcementSummary}
                shouldReduceMotion={shouldReduceMotion}
              >
                <AdminToggleSwitch
                  id="controls-toggle-announce"
                  checked={!!draft.announce?.on}
                  onChange={(next) =>
                    setDraft((d) => ({
                      ...d,
                      announce: { ...d.announce, on: next },
                    }))
                  }
                  label={lang === 'ur' ? 'اعلان بینر دکھائیں' : 'Show Live Announcement Banner'}
                  description={
                    lang === 'ur'
                      ? 'ہوم اسکرین کے اوپر فوری نوٹس یا لنک بینر دکھائیں۔'
                      : 'Displays a dismissible announcement strip at the top of the app.'
                  }
                  statusText={
                    draft.announce?.on
                      ? lang === 'ur'
                        ? 'ظاہر'
                        : 'Live'
                      : lang === 'ur'
                        ? 'بند'
                        : 'Off'
                  }
                />

                {draft.announce?.on && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--mut)] mb-1">
                        {lang === 'ur' ? 'اردو اعلان' : 'Urdu Text'}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.announce?.ur || ''}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            announce: { ...d.announce, ur: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--mut)] mb-1">
                        {lang === 'ur' ? 'انگریزی اعلان' : 'English Text'}
                      </label>
                      <textarea
                        rows={2}
                        value={draft.announce?.en || ''}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            announce: { ...d.announce, en: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--tx)]"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}
              </CollapsibleAdminCard>
            </div>
          );
        })()}

        {/* 2. ANNOUNCEMENT BANNER */}
        {tab === 'announce' && (
          <div className="space-y-3">
            <AdminToggleSwitch
              id="tab-toggle-announce"
              checked={!!draft.announce?.on}
              onChange={(next) =>
                setDraft((d) => ({
                  ...d,
                  announce: { ...d.announce, on: next },
                }))
              }
              label={lang === 'ur' ? 'اعلان بینر دکھائیں' : 'Show Live Announcement Banner'}
              description={
                lang === 'ur'
                  ? 'تمام صارفین کے ہوم پیج پر فوری نوٹس بینر دکھائیں۔'
                  : 'Displays a top notice strip across every installed user app.'
              }
              statusText={
                draft.announce?.on
                  ? lang === 'ur'
                    ? 'ظاہر'
                    : 'Live'
                  : lang === 'ur'
                    ? 'بند'
                    : 'Off'
              }
            />
            <div>
              <label className="block text-xs text-[var(--mut)] mb-1">Urdu Text</label>
              <textarea
                rows={2}
                value={draft.announce?.ur || ''}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    announce: { ...d.announce, ur: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--mut)] mb-1">English Text</label>
              <textarea
                rows={2}
                value={draft.announce?.en || ''}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    announce: { ...d.announce, en: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--mut)] mb-1">Action Link (optional https://...)</label>
              <input
                value={draft.announce?.link || ''}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    announce: { ...d.announce, link: e.target.value },
                  }))
                }
                placeholder="https://..."
                dir="ltr"
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* 3. PRAYER OFFSETS */}
        {tab === 'prayer' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[var(--mut)]">
                {lang === 'ur'
                  ? 'ہر نماز کے وقت میں منٹ (+ یا -) ایڈجسٹ کریں۔'
                  : 'Adjust global minute offsets (-120 to +120) for each prayer.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap');
                  setDraft((d) => ({
                    ...d,
                    prayerOff: {
                      Fajr: 0,
                      Sunrise: 0,
                      Dhuhr: 0,
                      Asr: 0,
                      Maghrib: 0,
                      Isha: 0,
                    },
                  }));
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--bd)] text-xs font-semibold"
              >
                {lang === 'ur' ? 'سب 0 کریں' : 'Reset All'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PRAYER_NAMES.map(({ key, en, ur }) => {
                const currentVal = Number(draft.prayerOff?.[key] ?? 0);
                const updatePrayer = (nextVal: number) => {
                  const clamped = Math.max(-120, Math.min(120, Math.trunc(nextVal) || 0));
                  setDraft((d) => ({
                    ...d,
                    prayerOff: { ...d.prayerOff, [key]: clamped },
                  }));
                };
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--tx)]">
                        {lang === 'ur' ? `${ur} · ${en}` : en}
                      </span>
                      <span
                        dir="ltr"
                        className={`text-[11px] font-bold tabular-nums ${
                          currentVal === 0 ? 'text-[var(--mut)]' : 'text-[var(--pri)]'
                        }`}
                      >
                        {currentVal > 0 ? `+${currentVal}m` : `${currentVal}m`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5" dir="ltr">
                      <button
                        type="button"
                        aria-label={`Decrease ${en} offset`}
                        onClick={() => {
                          triggerHaptic('tap');
                          updatePrayer(currentVal - 1);
                        }}
                        className="w-9 h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] text-sm font-bold text-[var(--tx)] hover:border-[var(--pri)] shrink-0"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={-120}
                        max={120}
                        value={currentVal}
                        onChange={(e) => updatePrayer(Number(e.target.value))}
                        className="w-full min-w-0 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2 py-1.5 text-center text-sm font-bold tabular-nums text-[var(--tx)]"
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${en} offset`}
                        onClick={() => {
                          triggerHaptic('tap');
                          updatePrayer(currentVal + 1);
                        }}
                        className="w-9 h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] text-sm font-bold text-[var(--tx)] hover:border-[var(--pri)] shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. DAILY HADITHS */}
        {tab === 'daily' && (
          <div className="space-y-3">
            {(draft.daily || []).map((item, idx) => (
              <div key={idx} className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3.5 space-y-2.5">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span>Daily Hadith #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        daily: (d.daily || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-red-600 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ur' ? 'حذف' : 'Remove'}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="Arabic text"
                  value={item.ar}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      daily: (d.daily || []).map((x, i) =>
                        i === idx ? { ...x, ar: e.target.value } : x
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--card)] p-2.5 text-sm font-arabic"
                  dir="rtl"
                />
                <textarea
                  rows={2}
                  placeholder="Urdu translation"
                  value={item.ur}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      daily: (d.daily || []).map((x, i) =>
                        i === idx ? { ...x, ur: e.target.value } : x
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--card)] p-2.5 text-sm"
                  dir="rtl"
                />
                <input
                  placeholder="Book / Reference (e.g. Sahih Bukhari 1)"
                  value={item.s}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      daily: (d.daily || []).map((x, i) =>
                        i === idx ? { ...x, s: e.target.value } : x
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--card)] p-2.5 text-sm"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  daily: [...(d.daily || []), { ar: '', ur: '', s: '' }],
                }))
              }
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm font-bold hover:border-[var(--pri)]/50"
            >
              <Plus className="w-4 h-4 text-[var(--pri)]" />
              <span>{lang === 'ur' ? 'نئی روزانہ حدیث شامل کریں' : 'Add Daily Hadith'}</span>
            </button>
          </div>
        )}

        {/* 5. CUSTOM PAGES & HOME TILES */}
        {tab === 'pages' && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--mut)]">
              {lang === 'ur'
                ? 'ہوم اسکرین پر نئے اسلامی صفحات اور کارڈز شامل یا تبدیل کریں۔'
                : 'Create custom Islamic pages & tiles that appear directly on the Home screen.'}
            </p>
            {(draft.pages || []).map((pg, pIdx) => {
              const updatePage = (patch: Partial<CustomPage>) =>
                setDraft((d) => ({
                  ...d,
                  pages: (d.pages || []).map((x, i) => (i === pIdx ? { ...x, ...patch } : x)),
                }));

              return (
                <div key={pg.id || pIdx} className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--pri)]">
                      Page #{pIdx + 1} · {pg.id}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          pages: (d.pages || []).filter((_, i) => i !== pIdx),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'حذف' : 'Delete Page'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      placeholder="Slug ID (e.g. ramadan_guide)"
                      value={pg.id}
                      onChange={(e) =>
                        updatePage({ id: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') })
                      }
                      className="rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 text-xs"
                      dir="ltr"
                    />
                    <input
                      placeholder="Urdu Title"
                      value={pg.ur || ''}
                      onChange={(e) => updatePage({ ur: e.target.value })}
                      className="rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 text-xs"
                    />
                    <input
                      placeholder="English Title"
                      value={pg.en || ''}
                      onChange={(e) => updatePage({ en: e.target.value })}
                      className="rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 text-xs"
                      dir="ltr"
                    />
                  </div>

                  <div className="space-y-2 ps-2 border-s-2 border-[var(--pri)]/30">
                    {(pg.blocks || []).map((blk, bIdx) => (
                      <div key={bIdx} className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-2.5 space-y-2">
                        <div className="flex justify-between items-center text-[11px] font-semibold text-[var(--mut)]">
                          <span>Block #{bIdx + 1}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updatePage({
                                blocks: (pg.blocks || []).filter((_, i) => i !== bIdx),
                              })
                            }
                            className="text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          placeholder="Heading"
                          value={blk.t || ''}
                          onChange={(e) =>
                            updatePage({
                              blocks: (pg.blocks || []).map((b, i) =>
                                i === bIdx ? { ...b, t: e.target.value } : b
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                        />
                        <textarea
                          rows={2}
                          placeholder="Arabic (optional)"
                          value={blk.ar || ''}
                          onChange={(e) =>
                            updatePage({
                              blocks: (pg.blocks || []).map((b, i) =>
                                i === bIdx ? { ...b, ar: e.target.value } : b
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] p-2 text-xs font-arabic"
                          dir="rtl"
                        />
                        <textarea
                          rows={2}
                          placeholder="Body / Urdu / English text"
                          value={blk.ur || ''}
                          onChange={(e) =>
                            updatePage({
                              blocks: (pg.blocks || []).map((b, i) =>
                                i === bIdx ? { ...b, ur: e.target.value } : b
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] p-2 text-xs"
                        />
                        <input
                          placeholder="Source / Reference (optional)"
                          value={blk.src || ''}
                          onChange={(e) =>
                            updatePage({
                              blocks: (pg.blocks || []).map((b, i) =>
                                i === bIdx ? { ...b, src: e.target.value } : b
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updatePage({
                          blocks: [...(pg.blocks || []), { t: '', ar: '', ur: '', src: '' }],
                        })
                      }
                      className="text-xs font-bold text-[var(--pri)] hover:underline py-1"
                    >
                      + Add Content Block
                    </button>
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  pages: [
                    ...(d.pages || []),
                    {
                      id: `page_${Date.now().toString(36)}`,
                      ur: 'نیا صفحہ',
                      en: 'New Page',
                      icon: 'star',
                      blocks: [{ t: '', ar: '', ur: '', src: '' }],
                    },
                  ],
                }))
              }
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm font-bold"
            >
              <Plus className="w-4 h-4 text-[var(--pri)]" />
              <span>{lang === 'ur' ? 'نیا کسٹم صفحہ بنائیں' : 'Add Custom Home Page'}</span>
            </button>
          </div>
        )}

        {/* 6. CUSTOM DUAS & CATEGORIES */}
        {tab === 'duas' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'اضافی دعا کی اقسام (Categories)' : 'Custom Dua Categories'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      duaCats: [...(d.duaCats || []), { ur: 'نئی قسم', en: 'New Category', icon: 'heart' }],
                    }))
                  }
                  className="text-xs font-bold text-[var(--pri)]"
                >
                  + Add Category
                </button>
              </div>
              {(draft.duaCats || []).map((cat, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    placeholder="Urdu"
                    value={cat.ur || ''}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        duaCats: (d.duaCats || []).map((c, i) =>
                          i === idx ? { ...c, ur: e.target.value } : c
                        ),
                      }))
                    }
                    className="col-span-5 rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    placeholder="English"
                    value={cat.en || ''}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        duaCats: (d.duaCats || []).map((c, i) =>
                          i === idx ? { ...c, en: e.target.value } : c
                        ),
                      }))
                    }
                    className="col-span-5 rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        duaCats: (d.duaCats || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="col-span-2 text-xs text-red-600 font-semibold text-center"
                  >
                    Del
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--bd)] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'اضافی دعائیں' : 'Custom Duas'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      duas: [...(d.duas || []), { cat: 0, t: '', ar: '', ur: '', src: '' }],
                    }))
                  }
                  className="text-xs font-bold text-[var(--pri)]"
                >
                  + Add Dua
                </button>
              </div>
              {(draft.duas || []).map((dua, idx) => (
                <div key={idx} className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">Dua #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          duas: (d.duas || []).filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs text-red-600 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Category Index (0..)"
                      value={dua.cat}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          duas: (d.duas || []).map((x, i) =>
                            i === idx ? { ...x, cat: Math.max(0, Number(e.target.value) || 0) } : x
                          ),
                        }))
                      }
                      className="rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                      dir="ltr"
                    />
                    <input
                      placeholder="Dua Title"
                      value={dua.t || ''}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          duas: (d.duas || []).map((x, i) =>
                            i === idx ? { ...x, t: e.target.value } : x
                          ),
                        }))
                      }
                      className="sm:col-span-2 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Arabic text"
                    value={dua.ar || ''}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        duas: (d.duas || []).map((x, i) =>
                          i === idx ? { ...x, ar: e.target.value } : x
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[var(--bd)] bg-[var(--card)] p-2 text-xs font-arabic"
                    dir="rtl"
                  />
                  <textarea
                    rows={2}
                    placeholder="Urdu translation"
                    value={dua.ur || ''}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        duas: (d.duas || []).map((x, i) =>
                          i === idx ? { ...x, ur: e.target.value } : x
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[var(--bd)] bg-[var(--card)] p-2 text-xs"
                  />
                  <input
                    placeholder="Reference"
                    value={dua.src || ''}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        duas: (d.duas || []).map((x, i) =>
                          i === idx ? { ...x, src: e.target.value } : x
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. CUSTOM HADITH BOOKS */}
        {tab === 'books' && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--mut)]">
              {lang === 'ur'
                ? 'حدیث سیکشن میں اپنی کسٹم حدیث کتب اور احادیث شامل کریں۔'
                : 'Add custom Hadith collections and entries directly to the Hadith library.'}
            </p>
            {(draft.books || []).map((bk, bIdx) => {
              const updateBook = (patch: Partial<CustomBook>) =>
                setDraft((d) => ({
                  ...d,
                  books: (d.books || []).map((x, i) => (i === bIdx ? { ...x, ...patch } : x)),
                }));

              return (
                <div key={bk.id || bIdx} className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--pri)]">
                      Book #{bIdx + 1} · {bk.id}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          books: (d.books || []).filter((_, i) => i !== bIdx),
                        }))
                      }
                      className="text-xs font-semibold text-red-600"
                    >
                      Delete Book
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      placeholder="Book ID (e.g. arbaeen)"
                      value={bk.id}
                      onChange={(e) =>
                        updateBook({ id: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') })
                      }
                      className="rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                      dir="ltr"
                    />
                    <input
                      placeholder="Urdu Name"
                      value={bk.ur || ''}
                      onChange={(e) => updateBook({ ur: e.target.value })}
                      className="rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                    />
                    <input
                      placeholder="English Name"
                      value={bk.en || ''}
                      onChange={(e) => updateBook({ en: e.target.value })}
                      className="rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                      dir="ltr"
                    />
                  </div>

                  <div className="space-y-2 ps-2 border-s-2 border-[var(--pri)]/30">
                    {(bk.hadith || []).map((hd, hIdx) => (
                      <div key={hIdx} className="rounded-xl border border-[var(--bd)] bg-[var(--card)] p-2.5 space-y-2">
                        <div className="flex justify-between items-center text-[11px] font-semibold">
                          <span>Hadith #{hd.n}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateBook({
                                hadith: (bk.hadith || []).filter((_, i) => i !== hIdx),
                              })
                            }
                            className="text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Arabic"
                          value={hd.ar || ''}
                          onChange={(e) =>
                            updateBook({
                              hadith: (bk.hadith || []).map((x, i) =>
                                i === hIdx ? { ...x, ar: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] p-2 text-xs font-arabic"
                          dir="rtl"
                        />
                        <textarea
                          rows={2}
                          placeholder="Urdu"
                          value={hd.ur || ''}
                          onChange={(e) =>
                            updateBook({
                              hadith: (bk.hadith || []).map((x, i) =>
                                i === hIdx ? { ...x, ur: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] p-2 text-xs"
                        />
                        <input
                          placeholder="Reference / Grade"
                          value={hd.ref || ''}
                          onChange={(e) =>
                            updateBook({
                              hadith: (bk.hadith || []).map((x, i) =>
                                i === hIdx ? { ...x, ref: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateBook({
                          hadith: [
                            ...(bk.hadith || []),
                            {
                              n: (bk.hadith || []).length + 1,
                              c: 1,
                              ar: '',
                              ur: '',
                              ref: '',
                            },
                          ],
                        })
                      }
                      className="text-xs font-bold text-[var(--pri)] hover:underline py-1"
                    >
                      + Add Hadith to Book
                    </button>
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  books: [
                    ...(d.books || []),
                    {
                      id: `book_${Date.now().toString(36)}`,
                      ur: 'نئی کتاب',
                      en: 'New Book',
                      color: '#0b5d57',
                      chapters: [{ id: 1, ur: 'باب اول', en: 'Chapter 1' }],
                      hadith: [],
                    },
                  ],
                }))
              }
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-sm font-bold"
            >
              <Plus className="w-4 h-4 text-[var(--pri)]" />
              <span>{lang === 'ur' ? 'نئی حدیث کتاب شامل کریں' : 'Add Custom Hadith Book'}</span>
            </button>
          </div>
        )}

        {/* 8. DEVELOPER PROFILE */}
        {tab === 'profile' && (
          <div className="space-y-3">
            {(['name', 'role', 'yt', 'linktree'] as const).map((field) => (
              <div key={field}>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1 capitalize">
                  {field}
                </label>
                <input
                  value={draft.profile?.[field] || ''}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      profile: { ...d.profile, [field]: e.target.value },
                    }))
                  }
                  dir={field === 'yt' || field === 'linktree' ? 'ltr' : undefined}
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                About Bio (Urdu)
              </label>
              <textarea
                rows={3}
                value={draft.profile?.about_ur || ''}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    profile: { ...d.profile, about_ur: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                About Bio (English)
              </label>
              <textarea
                rows={3}
                value={draft.profile?.about_en || ''}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    profile: { ...d.profile, about_en: e.target.value },
                  }))
                }
                dir="ltr"
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {/* 9. IMMUTABLE AUDIT LOGS */}
        {tab === 'logs' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'تبدیلیوں کا ریکارڈ (Accountability Audit Log)' : 'Live Configuration Audit Log'}
                </h3>
                <p className="text-[11px] text-[var(--mut)]">
                  {lang === 'ur'
                    ? 'ایپ کی لائیو سیٹنگز میں کی گئی ہر تبدیلی یہاں تاریخ اور تفصیل کے ساتھ محفوظ رہتی ہے۔'
                    : 'Immutable append-only Firestore record of every live app configuration & security update.'}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setLogsLoading(true);
                  try {
                    const fresh = await fetchAdminAuditLogs(50);
                    setAuditLogs(fresh);
                  } finally {
                    setLogsLoading(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                <span>{lang === 'ur' ? 'ریفریش' : 'Refresh'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', ur: 'سب لاگز', en: 'All' },
                  { id: 'publish_config', ur: 'کنفیگ اپڈیٹس', en: 'Config Publishes' },
                  { id: 'update_security_gate', ur: 'سیکیورٹی گیٹ', en: 'Security Gate' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLogFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    logFilter === f.id
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--tx)]'
                  }`}
                >
                  {lang === 'ur' ? f.ur : f.en}
                </button>
              ))}
            </div>

            {logsLoading && filteredLogs.length === 0 ? (
              <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-4 text-xs text-[var(--mut)]">
                {lang === 'ur' ? 'لاگز لوڈ ہو رہے ہیں…' : 'Loading audit trail…'}
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-4 text-xs text-[var(--mut)]">
                {lang === 'ur'
                  ? 'ابھی کوئی آڈٹ لاگ درج نہیں ہے۔ کوئی تبدیلی کر کے "Publish Live to All Users" دبائیں۔'
                  : 'No audit log entries yet. Publish a configuration change to record your first accountability entry.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pe-1">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--pri-soft)] text-[var(--pri)] font-bold">
                          {log.action}
                        </span>
                        {log.changedSections.map((sec) => (
                          <span
                            key={sec}
                            className="px-2 py-0.5 rounded-md border border-[var(--bd)] bg-[var(--card)] text-[var(--tx)] font-semibold"
                          >
                            {sec}
                          </span>
                        ))}
                      </div>
                      <span className="text-[var(--mut)] tabular-nums" dir="ltr">
                        {new Date(log.createdAtMs).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[var(--tx)] leading-relaxed">
                      {log.summary}
                    </p>
                    <div className="text-[11px] text-[var(--mut)]" dir="ltr">
                      Actor: {log.actorEmail}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 10. FIRESTORE ADMIN GATE PASSWORD MANAGEMENT */}
        {tab === 'security' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--tx)]">
                {lang === 'ur' ? 'Firestore ایڈمن پاسورڈ گیٹ' : 'Firestore Admin Gate Security'}
              </h3>
              <p className="text-xs text-[var(--mut)] mt-0.5 leading-relaxed">
                {lang === 'ur'
                  ? 'یہ پاسورڈ Firestore میں salted SHA-256 شکل میں محفوظ ہوتا ہے تاکہ صرف ایپ مالک ہی ایڈمن ٹولز تک رسائی حاصل کر سکے۔'
                  : 'Stored salted & SHA-256 hashed in owner-isolated Firestore (/adminSecurity/adminGate) so only you can unlock the Admin tab.'}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSaveNewGatePassword(setupPw, setupPwConfirm, setupHint, true);
              }}
              className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'نیا ایڈمن پاسورڈ (کم از کم ۶ حروف)' : 'New Admin Gate Password (min 6 chars)'}
                </label>
                <input
                  type={gateShowPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={setupPw}
                  onChange={(e) => setSetupPw(e.target.value)}
                  placeholder="••••••"
                  dir="ltr"
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'پاسورڈ دوبارہ لکھیں' : 'Confirm New Password'}
                </label>
                <input
                  type={gateShowPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={setupPwConfirm}
                  onChange={(e) => setSetupPwConfirm(e.target.value)}
                  placeholder="••••••"
                  dir="ltr"
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--mut)] mb-1">
                  {lang === 'ur' ? 'پاسورڈ اشارہ (اختیاری)' : 'Optional Hint'}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={setupHint}
                  onChange={(e) => setSetupHint(e.target.value)}
                  placeholder={gateDoc?.hint || (lang === 'ur' ? 'نیا اشارہ لکھیں' : 'Enter hint')}
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 text-sm"
                />
              </div>

              {gateError && (
                <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
                  {gateError}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={gateBusy}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[42px] disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {gateBusy
                      ? lang === 'ur'
                        ? 'اپڈیٹ ہو رہا ہے...'
                        : 'Updating...'
                      : lang === 'ur'
                        ? 'پاسورڈ تبدیل کریں'
                        : 'Update Firestore Password'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleLockGateNow}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-bold text-[var(--tx)] min-h-[42px]"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{lang === 'ur' ? 'فوراً لاک کریں' : 'Lock Gate Now'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 11. BACKUP / JSON / OPTIONAL GITHUB MIRROR */}
        {tab === 'backup' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5 text-[var(--pri)]" />
                <span>Download content.json</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(jsonText);
                    onToast?.(lang === 'ur' ? 'JSON کاپی ہو گیا' : 'JSON copied');
                  } catch {
                    // ignore clipboard rejection
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold"
              >
                <Copy className="w-3.5 h-3.5 text-[var(--pri)]" />
                <span>Copy JSON</span>
              </button>
            </div>

            <div className="space-y-2">
              <textarea
                rows={12}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-3 font-mono text-xs"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => {
                  const parsed = safeJsonParse<unknown>(jsonText);
                  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    setStatusMsg('Invalid JSON syntax.');
                    return;
                  }
                  setDraft(buildInitialDraft(sanitizeLiveConfig(parsed)));
                  setStatusMsg('JSON validated and applied to draft.');
                }}
                className="w-full py-2.5 rounded-xl border border-[var(--bd)] text-sm font-semibold"
              >
                Apply JSON to Draft
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--bd)] space-y-2.5">
              <div className="text-xs font-bold text-[var(--tx)]">
                Optional: Mirror to GitHub content.json
              </div>
              <input
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="GitHub PAT (github_pat_... session-only)"
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
                dir="ltr"
              />
              <input
                type="text"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="owner/repo"
                className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs"
                dir="ltr"
              />
              <button
                type="button"
                disabled={publishingGh}
                onClick={handlePublishGitHub}
                className="w-full py-2.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-bold disabled:opacity-50"
              >
                {publishingGh ? 'Pushing...' : 'Push Mirror to GitHub'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
