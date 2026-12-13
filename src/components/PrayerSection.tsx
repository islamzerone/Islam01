import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlarmClock,
  Bell,
  BellOff,
  Loader2,
  LocateFixed,
  MapPin,
  Play,
  RefreshCw,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ASR_SCHOOLS, CITIES, PRAYER_METHODS, PRAYER_NAMES } from '../data/islamicData';
import {
  format12h,
  type ActivePrayerAlarm,
  type CustomCityInput,
  type GpsCoords,
  type NextPrayerState,
  type PrayerAlarmScheduleConfig,
  type PrayerLocationMode,
  type ReminderLeadMinutes,
  type ScheduledPrayerSlot,
  type SehriIftarState,
} from '../hooks/usePrayerTimes';
import type { Lang } from '../types/islam01';
import { getHijriMonthName, toHijri } from '../utils/hijri';
import { triggerHaptic } from '../utils/haptics';
import { ALARM_TONES, type AlarmToneId } from '../utils/prayerAlarm';
import { RamadanCountdownCard } from './RamadanCountdownCard';

interface PrayerSectionProps {
  lang: Lang;
  hijriAdj: number;
  ramadanMode: boolean;
  times: Record<string, string> | null;
  adjustedBaseTimes: Record<string, string> | null;
  userOffsets: Record<string, number>;
  nextPrayer: NextPrayerState | null;
  sehriIftar: SehriIftarState | null;
  clockStr: string;
  nowInTz: Date;
  timezone: string;
  locationLabel: string;
  locationMode: PrayerLocationMode;
  coords: GpsCoords | null;
  customCity: CustomCityInput;
  detectingLocation: boolean;
  locationError: string;
  cityIndex: number;
  method: string;
  methodLabel: string;
  asrSchool: string;
  asrSchoolLabel: string;
  loading: boolean;
  error: string;
  notificationsEnabled: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  alarmConfig: PrayerAlarmScheduleConfig;
  scheduledSlots: ScheduledPrayerSlot[];
  nextScheduledSlot: ScheduledPrayerSlot | null;
  activeAlarm: ActivePrayerAlarm | null;
  onSetCity: (idx: number) => void;
  onSetCustomCity: (city: string, country: string) => void;
  onRequestGps: (
    onDenied?: (reason?: string) => void,
    onSuccess?: (coords: GpsCoords) => void
  ) => void;
  onSetMethod: (val: string) => void;
  onSetAsrSchool: (val: string) => void;
  onSaveOffset: (key: string, hm: string) => void;
  onResetOffset: (key: string) => void;
  onToggleNotifications: () => void;
  onRequestNotificationPermission: () => void;
  onTestNotification: () => void;
  onTogglePrayerAlarmEnabled: (key: string) => void;
  onTogglePrayerAlarmAudible: (key: string) => void;
  onSetAlarmLeadMinutes: (mins: 0 | 5 | 10 | 15) => void;
  onTogglePrayerReminder: (key: string) => void;
  onSetPrayerReminderLead: (key: string, mins: ReminderLeadMinutes) => void;
  onSetAlarmMasterSound: (enabled: boolean) => void;
  onSetAlarmTone: (tone: AlarmToneId) => void;
  onSetAlarmVolume: (vol: number) => void;
  onPreviewAlarmSound: () => void;
  onDismissActiveAlarm: () => void;
  onSnoozeActiveAlarm: (minutes?: number) => void;
  onReload: () => void;
  onToast: (msg: string) => void;
}

export const PrayerSection: React.FC<PrayerSectionProps> = ({
  lang,
  hijriAdj,
  ramadanMode,
  times,
  adjustedBaseTimes,
  userOffsets,
  nextPrayer,
  sehriIftar,
  clockStr,
  nowInTz,
  timezone,
  locationLabel,
  locationMode,
  coords,
  customCity,
  detectingLocation,
  locationError,
  cityIndex,
  method,
  methodLabel,
  asrSchool,
  asrSchoolLabel,
  loading,
  error,
  notificationsEnabled,
  notificationPermission,
  alarmConfig,
  scheduledSlots,
  nextScheduledSlot,
  activeAlarm,
  onSetCity,
  onSetCustomCity,
  onRequestGps,
  onSetMethod,
  onSetAsrSchool,
  onSaveOffset,
  onResetOffset,
  onToggleNotifications,
  onRequestNotificationPermission,
  onTestNotification,
  onTogglePrayerAlarmEnabled,
  onTogglePrayerAlarmAudible,
  onSetAlarmLeadMinutes,
  onTogglePrayerReminder,
  onSetPrayerReminderLead,
  onSetAlarmMasterSound,
  onSetAlarmTone,
  onSetAlarmVolume,
  onPreviewAlarmSound,
  onDismissActiveAlarm,
  onSnoozeActiveAlarm,
  onReload,
  onToast,
}) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showManualInput, setShowManualInput] = useState<boolean>(
    () => locationMode === 'custom'
  );
  const [manualCityText, setManualCityText] = useState<string>(() => customCity.city || '');
  const [manualCountryText, setManualCountryText] = useState<string>(
    () => customCity.country || ''
  );
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (locationMode === 'custom') {
      setShowManualInput(true);
      if (customCity.city) setManualCityText(customCity.city);
      setManualCountryText(customCity.country || '');
    }
  }, [locationMode, customCity.city, customCity.country]);

  useEffect(() => {
    if (locationError) {
      setShowManualInput(true);
    }
  }, [locationError]);

  const handleDetectLocation = () => {
    triggerHaptic('tap');
    onRequestGps(
      (reason) => {
        setShowManualInput(true);
        setTimeout(() => manualInputRef.current?.focus(), 60);
        onToast(
          reason ||
            (lang === 'ur'
              ? 'لوکیشن نہیں مل سکی۔ براہ کرم اپنا شہر درج کریں۔'
              : 'Could not detect location. Please select or enter a city.')
        );
      },
      (detected) => {
        triggerHaptic('milestone');
        setShowManualInput(false);
        onToast(
          lang === 'ur'
            ? `لوکیشن اپ ڈیٹ ہو گئی (${detected.lat.toFixed(2)}°, ${detected.lng.toFixed(2)}°)`
            : `Location updated (${detected.lat.toFixed(2)}°, ${detected.lng.toFixed(2)}°)`
        );
      }
    );
  };

  const handleCitySelectChange = (value: string) => {
    triggerHaptic('tap');
    if (value === 'manual') {
      setShowManualInput(true);
      setTimeout(() => manualInputRef.current?.focus(), 40);
      return;
    }
    setShowManualInput(false);
    onSetCity(Number(value));
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCity = manualCityText.trim();
    if (!trimmedCity) {
      onToast(lang === 'ur' ? 'براہ کرم شہر کا نام لکھیں۔' : 'Please enter a city name.');
      manualInputRef.current?.focus();
      return;
    }
    triggerHaptic('tap');
    onSetCustomCity(trimmedCity, manualCountryText.trim());
    onToast(
      lang === 'ur'
        ? `${trimmedCity} کے اوقات اپ ڈیٹ ہو رہے ہیں…`
        : `Updating prayer times for ${trimmedCity}…`
    );
  };

  const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';
  const hijri = toHijri(nowInTz, hijriAdj);

  const openEditor = (key: string) => {
    if (!times || !adjustedBaseTimes?.[key]) return;
    triggerHaptic('tap');
    setEditingKey(key);
    setEditValue(times[key]);
  };

  const isPassed = (hm: string, key: string) => {
    if (!hm || key === nextPrayer?.key) return false;
    const [h, m] = hm.split(':').map(Number);
    const target = new Date(
      nowInTz.getFullYear(),
      nowInTz.getMonth(),
      nowInTz.getDate(),
      h,
      m,
      0
    );
    return target <= nowInTz;
  };

  const editingPrayer = PRAYER_NAMES.find((p) => p.key === editingKey);

  const countdownDisplay = (() => {
    if (!nextPrayer) {
      return {
        primary: '--:--',
        detail: lang === 'ur' ? 'باقی وقت' : 'Time remaining',
        inline: '--:--',
        isUrgent: false,
      };
    }

    const totalSec = nextPrayer.secondsLeft;
    const pad = (n: number) => String(n).padStart(2, '0');

    if (nextPrayer.isWithinTenMin) {
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      const mmss = `${pad(mins)}:${pad(secs)}`;
      return {
        primary: mmss,
        detail:
          lang === 'ur'
            ? `۱۰ منٹ سے کم · ${totalSec} سیکنڈ باقی`
            : `Under 10 min · ${totalSec}s remaining`,
        inline: mmss,
        isUrgent: true,
      };
    }

    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const hmText =
      lang === 'ur'
        ? hrs > 0
          ? `${hrs} گھنٹے ${mins} منٹ`
          : `${mins} منٹ`
        : hrs > 0
          ? `${hrs}h ${pad(mins)}m`
          : `${mins}m`;

    return {
      primary: lang === 'ur' ? hmText : hrs > 0 ? `${hrs}h ${pad(mins)}m` : `${mins}m`,
      detail:
        lang === 'ur'
          ? 'نماز تک باقی وقت'
          : 'Time remaining until prayer',
      inline: hmText,
      isUrgent: false,
    };
  })();

  const formattedCoords =
    locationMode === 'gps' && coords
      ? `${coords.lat.toFixed(4)}°, ${coords.lng.toFixed(4)}°`
      : null;

  const formatDurationShort = (ms: number) => {
    const totalMin = Math.max(1, Math.round(ms / 60000));
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (lang === 'ur') {
      return hrs > 0 ? `${hrs} گھنٹے ${mins} منٹ` : `${mins} منٹ`;
    }
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  const activeScheduledCount = scheduledSlots.filter((s) => s.enabled).length;
  const audibleScheduledCount = scheduledSlots.filter(
    (s) => s.enabled && alarmConfig.soundEnabled && s.audible
  ).length;

  return (
    <div className="space-y-4">
      {activeAlarm && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,var(--card))] p-4 shadow-md flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--acc)] text-white flex items-center justify-center shrink-0">
              <AlarmClock className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-bold text-base text-[var(--tx)]">
                {activeAlarm.isTest
                  ? lang === 'ur'
                    ? `آزمائشی الارم · ${activeAlarm.label}`
                    : `Test Alarm · ${activeAlarm.label}`
                  : activeAlarm.reminderLeadMinutes !== undefined
                    ? lang === 'ur'
                      ? `نماز کی یاددہانی · ${activeAlarm.label} (${activeAlarm.reminderLeadMinutes} منٹ قبل)`
                      : `Prayer Reminder · ${activeAlarm.label} (${activeAlarm.reminderLeadMinutes}m before)`
                    : lang === 'ur'
                      ? `نماز کا وقت · ${activeAlarm.label}`
                      : `Prayer Time · ${activeAlarm.label}`}
              </div>
              <div className="text-xs text-[var(--mut)] mt-0.5 tabular-nums">
                {activeAlarm.time12} · {activeAlarm.methodLabel}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                onSnoozeActiveAlarm(5);
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-xs font-bold text-[var(--tx)] hover:border-[var(--pri)] min-h-[44px] whitespace-nowrap"
            >
              {lang === 'ur' ? '۵ منٹ مؤخر' : 'Snooze 5m'}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('toggle');
                onDismissActiveAlarm();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-bold min-h-[44px] whitespace-nowrap"
            >
              <VolumeX className="w-4 h-4" />
              <span>{lang === 'ur' ? 'الارم بند کریں' : 'Stop Alarm'}</span>
            </button>
          </div>
        </div>
      )}

      {ramadanMode && (
        <RamadanCountdownCard
          lang={lang}
          sehriIftar={sehriIftar}
          locationLabel={locationLabel}
          hijriAdj={hijriAdj}
          onToast={onToast}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Countdown Banner */}
        <div
          className="lg:col-span-5 relative overflow-hidden rounded-3xl text-white p-6 shadow-md hero-pattern"
          style={{ background: 'linear-gradient(155deg, var(--g1), var(--g2))' }}
        >
          <div className="flex items-start justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="font-bold text-sm">
                {locationLabel} <span className="opacity-75 font-normal">· {timezone}</span>
              </div>
              {formattedCoords && (
                <div className="opacity-80 mt-0.5 tabular-nums" dir="ltr">
                  {formattedCoords}
                </div>
              )}
              <div className="opacity-85 mt-1">
                {nowInTz.toLocaleDateString(locale, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}{' '}
                · {hijri.d} {getHijriMonthName(hijri.m, lang)} {hijri.y}
              </div>
            </div>
            <div className="font-bold tabular-nums whitespace-nowrap" dir="ltr">
              {clockStr}
            </div>
          </div>

          <div className="text-center my-6">
            <div className="text-xs opacity-80">
              {lang === 'ur' ? 'اگلی نماز' : 'Next prayer'}
            </div>
            <div className="font-display text-4xl font-bold text-[#f3d58a] mt-1">
              {nextPrayer ? nextPrayer.label : '—'}
            </div>
            <div className="text-lg opacity-95 mt-0.5 tabular-nums" dir="ltr">
              {nextPrayer ? nextPrayer.time12 : '--:--'}
            </div>

            <div
              className={`mt-4 inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2 transition-colors ${
                countdownDisplay.isUrgent
                  ? 'bg-white/15 border border-[#f3d58a]/45'
                  : 'bg-white/10 border border-white/15'
              }`}
              aria-live="polite"
            >
              <Timer
                className={`w-5 h-5 shrink-0 ${
                  countdownDisplay.isUrgent ? 'text-[#f3d58a]' : 'text-white/85'
                }`}
              />
              <span
                className={`${
                  countdownDisplay.isUrgent || lang === 'en'
                    ? 'text-4xl'
                    : 'text-2xl sm:text-3xl'
                } font-bold tracking-wider tabular-nums ${
                  countdownDisplay.isUrgent ? 'text-[#f3d58a]' : 'text-white'
                }`}
                dir={countdownDisplay.isUrgent || lang === 'en' ? 'ltr' : 'rtl'}
              >
                {countdownDisplay.primary}
              </span>
            </div>
            <div
              className={`text-xs mt-2 tabular-nums ${
                countdownDisplay.isUrgent ? 'text-[#f3d58a] font-semibold' : 'opacity-80'
              }`}
            >
              {countdownDisplay.detail}
            </div>
          </div>

          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#f3d58a] to-white transition-all duration-700"
              style={{ width: `${nextPrayer?.progressPct || 0}%` }}
            />
          </div>
        </div>

        {/* Prayer Timetable & Settings */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-2 shadow-sm">
            {loading && !times && (
              <div className="p-4 text-sm text-[var(--mut)]">
                {lang === 'ur' ? 'لوڈ ہو رہا ہے…' : 'Loading…'}
              </div>
            )}
            {error && !times && (
              <div className="p-4 flex items-center justify-between gap-3">
                <span className="text-sm text-[var(--mut)]">{error}</span>
                <button
                  onClick={() => {
                    triggerHaptic('tap');
                    onReload();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--pri)] text-[var(--on)] text-xs font-semibold min-h-[40px] whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {lang === 'ur' ? 'دوبارہ کوشش' : 'Retry'}
                </button>
              </div>
            )}
            {error && times && (
              <div className="mx-2 my-1.5 px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-[var(--tx)] flex items-center justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('tap');
                    onReload();
                  }}
                  className="text-[var(--pri)] font-semibold whitespace-nowrap shrink-0 underline"
                >
                  {lang === 'ur' ? 'دوبارہ کوشش' : 'Retry'}
                </button>
              </div>
            )}
            {times && (
              <div className="divide-y divide-[var(--bd)]">
                {PRAYER_NAMES.map(({ key, en, ur }) => {
                  const isNext = nextPrayer?.key === key;
                  const passed = isPassed(times[key], key);
                  const hasCustom = !!userOffsets[key];
                  const slot = scheduledSlots.find((s) => s.key === key);
                  const isScheduledOn = notificationsEnabled && Boolean(slot?.enabled);
                  const isAudibleOn =
                    isScheduledOn && alarmConfig.soundEnabled && Boolean(slot?.audible);
                  return (
                    <button
                      key={key}
                      onClick={() => openEditor(key)}
                      className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-start transition-colors min-h-[52px] ${
                        isNext
                          ? 'bg-[color-mix(in_srgb,var(--pri)_14%,transparent)] font-bold text-[var(--tx)]'
                          : passed
                            ? 'opacity-55 text-[var(--tx)] hover:bg-[var(--bg)]'
                            : 'text-[var(--tx)] hover:bg-[var(--bg)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block text-base">{lang === 'ur' ? ur : en}</span>
                        {isNext && nextPrayer && (
                          <span
                            className={`block text-xs tabular-nums mt-0.5 ${
                              countdownDisplay.isUrgent
                                ? 'text-[var(--acc)] font-bold'
                                : 'text-[var(--pri)] font-medium'
                            }`}
                          >
                            {lang === 'ur'
                              ? `اگلی نماز · ${countdownDisplay.inline} باقی`
                              : `Next · ${countdownDisplay.inline} left`}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {notificationsEnabled && slot?.reminderEnabled && (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--acc)] tabular-nums whitespace-nowrap"
                            title={
                              lang === 'ur'
                                ? `${slot.reminderLeadMinutes} منٹ قبل یاددہانی`
                                : `${slot.reminderLeadMinutes} min pre-prayer reminder`
                            }
                          >
                            <Timer className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'ur'
                                ? `-${slot.reminderLeadMinutes}م`
                                : `-${slot.reminderLeadMinutes}m`}
                            </span>
                          </span>
                        )}
                        {isScheduledOn && (
                          <span
                            className="text-[var(--pri)] opacity-85"
                            title={
                              isAudibleOn
                                ? lang === 'ur'
                                  ? 'آڈیو الارم فعال'
                                  : 'Audible alarm scheduled'
                                : lang === 'ur'
                                  ? 'بصری اطلاع فعال'
                                  : 'Visual notification scheduled'
                            }
                          >
                            {isAudibleOn ? (
                              <Volume2 className="w-4 h-4" />
                            ) : (
                              <Bell className="w-4 h-4" />
                            )}
                          </span>
                        )}
                        <span className="font-semibold tabular-nums text-base" dir="ltr">
                          {format12h(times[key], lang)}
                          {hasCustom ? ' *' : ''}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 space-y-3 shadow-sm">
            {/* Detect Location & Location Readout */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[var(--tx)]">
                    {lang === 'ur' ? 'مقام / شہر' : 'Location'}
                  </span>
                  <span className="block text-xs text-[var(--mut)] truncate tabular-nums">
                    {locationMode === 'gps' && formattedCoords
                      ? `${locationLabel} · ${formattedCoords}`
                      : locationLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detectingLocation}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--pri)] text-[var(--on)] py-2.5 px-4 text-sm font-semibold min-h-[44px] whitespace-nowrap shrink-0 disabled:opacity-65 transition-opacity"
                >
                  {detectingLocation ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LocateFixed className="w-4 h-4" />
                  )}
                  <span>
                    {detectingLocation
                      ? lang === 'ur'
                        ? 'معلوم ہو رہا ہے…'
                        : 'Detecting…'
                      : lang === 'ur'
                        ? 'لوکیشن معلوم کریں'
                        : 'Detect Location'}
                  </span>
                </button>
              </div>

              {locationError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-[var(--tx)]"
                >
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{locationError}</span>
                </div>
              )}

              {/* City Selection Dropdown + Manual Input Toggle */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="text-sm font-semibold text-[var(--tx)]" htmlFor="prayer-city">
                  {lang === 'ur' ? 'شہر منتخب کریں' : 'Select city'}
                </label>
                <div className="flex items-center gap-2 max-w-[65%]">
                  <select
                    id="prayer-city"
                    value={showManualInput || locationMode === 'custom' ? 'manual' : String(cityIndex)}
                    onChange={(e) => handleCitySelectChange(e.target.value)}
                    className="w-full rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--tx)] min-h-[44px]"
                  >
                    {CITIES.map((c, idx) => (
                      <option key={c[0]} value={String(idx)}>
                        {lang === 'ur' ? c[2] : c[0]}
                      </option>
                    ))}
                    <option value="manual">
                      {lang === 'ur' ? 'دیگر شہر (دستی لکھیں)…' : 'Other city (enter manually)…'}
                    </option>
                  </select>
                </div>
              </div>

              {!showManualInput && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      setShowManualInput(true);
                      setTimeout(() => manualInputRef.current?.focus(), 40);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--pri)] hover:underline py-1 whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {lang === 'ur'
                      ? 'لسٹ میں شہر نہیں؟ خود لکھیں'
                      : 'City not listed? Enter manually'}
                  </button>
                </div>
              )}

              {showManualInput && (
                <form
                  onSubmit={handleManualSubmit}
                  className="pt-2 space-y-2 border-t border-[var(--bd)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="manual-city-input"
                      className="text-xs font-semibold text-[var(--mut)]"
                    >
                      {lang === 'ur'
                        ? 'اپنا شہر (اور اختیاری ملک) لکھیں'
                        : 'Enter city manually (country optional)'}
                    </label>
                    {locationMode !== 'custom' && (
                      <button
                        type="button"
                        onClick={() => setShowManualInput(false)}
                        className="text-xs text-[var(--mut)] hover:text-[var(--tx)] py-0.5"
                      >
                        {lang === 'ur' ? 'بند کریں' : 'Hide'}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      ref={manualInputRef}
                      id="manual-city-input"
                      type="text"
                      value={manualCityText}
                      onChange={(e) => setManualCityText(e.target.value)}
                      placeholder={lang === 'ur' ? 'شہر (مثلاً لاہور، سیالکوٹ، لندن)' : 'City (e.g. London, Sialkot)'}
                      className="sm:col-span-5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--tx)] placeholder:text-[var(--mut)] min-h-[44px]"
                    />
                    <input
                      type="text"
                      value={manualCountryText}
                      onChange={(e) => setManualCountryText(e.target.value)}
                      placeholder={lang === 'ur' ? 'ملک (اختیاری)' : 'Country (optional)'}
                      className="sm:col-span-4 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--tx)] placeholder:text-[var(--mut)] min-h-[44px]"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-3 rounded-xl bg-[var(--pri)] text-[var(--on)] px-4 py-2 text-sm font-semibold min-h-[44px] whitespace-nowrap shrink-0"
                    >
                      {lang === 'ur' ? 'لاگو کریں' : 'Update'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--bd)]">
              <label className="text-sm font-semibold text-[var(--tx)]" htmlFor="prayer-method">
                {lang === 'ur' ? 'حساب کا طریقہ' : 'Calculation method'}
              </label>
              <select
                id="prayer-method"
                value={method}
                onChange={(e) => {
                  triggerHaptic('tap');
                  onSetMethod(e.target.value);
                }}
                className="max-w-[58%] rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--tx)] min-h-[44px]"
              >
                {PRAYER_METHODS.map(([val, en, ur]) => (
                  <option key={val} value={val}>
                    {lang === 'ur' ? ur : en}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--bd)]">
              <label className="text-sm font-semibold text-[var(--tx)]" htmlFor="prayer-asr">
                {lang === 'ur' ? 'عصر کا وقت' : 'Asr time'}
              </label>
              <select
                id="prayer-asr"
                value={asrSchool}
                onChange={(e) => {
                  triggerHaptic('tap');
                  onSetAsrSchool(e.target.value);
                }}
                className="max-w-[58%] rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--tx)] min-h-[44px]"
              >
                {ASR_SCHOOLS.map(([val, en, ur]) => (
                  <option key={val} value={val}>
                    {lang === 'ur' ? ur : en}
                  </option>
                ))}
              </select>
            </div>

            {/* Browser Notification & Audible Alarm Scheduler */}
            <div className="pt-3 border-t border-[var(--bd)] space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlarmClock className="w-4 h-4 text-[var(--pri)] shrink-0 mt-1" />
                  <div className="min-w-0">
                    <span className="block text-sm font-bold text-[var(--tx)]">
                      {lang === 'ur'
                        ? 'نماز نوٹیفکیشن و آڈیو الارم شیڈولر'
                        : 'Notification & Audible Alarm Scheduler'}
                    </span>
                    <span className="block text-xs text-[var(--mut)] mt-0.5">
                      {methodLabel} · {asrSchoolLabel}
                    </span>
                    <span className="block text-xs text-[var(--pri)] font-medium mt-0.5 tabular-nums">
                      {notificationsEnabled
                        ? nextScheduledSlot
                          ? lang === 'ur'
                            ? `اگلا الارم: ${nextScheduledSlot.ur} (${nextScheduledSlot.triggerTime12}) · ${activeScheduledCount} فعال (${audibleScheduledCount} آڈیو)`
                            : `Next alert: ${nextScheduledSlot.en} at ${nextScheduledSlot.triggerTime12} · ${activeScheduledCount} scheduled (${audibleScheduledCount} audible)`
                          : lang === 'ur'
                            ? 'کوئی نماز منتخب نہیں — نیچے سے منتخب کریں'
                            : 'No prayers selected below'
                        : lang === 'ur'
                          ? 'شیڈولر بند ہے — فعال کرنے کے لیے سوئچ آن کریں'
                          : 'Scheduler paused — enable switch to schedule alarms'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      onTestNotification();
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] transition-colors min-h-[40px] whitespace-nowrap"
                  >
                    {lang === 'ur' ? 'ٹیسٹ الارم' : 'Test Alarm'}
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notificationsEnabled}
                    aria-label={
                      lang === 'ur'
                        ? 'نماز نوٹیفکیشن شیڈولر'
                        : 'Prayer notification scheduler'
                    }
                    onClick={() => {
                      triggerHaptic('toggle');
                      onToggleNotifications();
                    }}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)] ${
                      notificationsEnabled ? 'bg-[var(--pri)]' : 'bg-[var(--bd)]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                        notificationsEnabled
                          ? lang === 'ur'
                            ? '-translate-x-5'
                            : 'translate-x-5'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {notificationPermission === 'default' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--tx)]">
                  <span>
                    {lang === 'ur'
                      ? 'بیک گراؤنڈ الرٹس کے لیے براؤزر نوٹیفکیشن کی اجازت دیں۔'
                      : 'Allow browser notifications for background prayer alerts.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap');
                      onRequestNotificationPermission();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--pri)] text-[var(--on)] font-semibold min-h-[36px] whitespace-nowrap"
                  >
                    {lang === 'ur' ? 'اجازت دیں' : 'Allow Notifications'}
                  </button>
                </div>
              )}

              {notificationPermission === 'denied' && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-[var(--tx)]">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'ur'
                      ? 'براؤزر میں نوٹیفکیشن بلاک ہیں، تاہم ایپ کھلی رہنے پر آڈیو الارم اور اسکرین بینر کام کریں گے۔'
                      : 'Browser notifications are blocked in site settings. In-app audible alarms and banners will still alert while this tab is open.'}
                  </span>
                </div>
              )}

              {/* Lead Time & Audible Tone Controls */}
              <div className="pt-2.5 border-t border-[var(--bd)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--mut)]">
                    {lang === 'ur' ? 'اطلاع کا وقت' : 'Alert timing'}
                  </span>
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)]"
                    role="group"
                    aria-label={lang === 'ur' ? 'اطلاع کا پیشگی وقت' : 'Reminder lead time'}
                  >
                    {([0, 5, 10, 15] as const).map((mins) => {
                      const active = alarmConfig.leadMinutes === mins;
                      const label =
                        mins === 0
                          ? lang === 'ur'
                            ? 'عین وقت پر'
                            : 'At time'
                          : lang === 'ur'
                            ? `${mins} منٹ پہلے`
                            : `-${mins}m`;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            triggerHaptic('tap');
                            onSetAlarmLeadMinutes(mins);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] whitespace-nowrap ${
                            active
                              ? 'bg-[var(--pri)] text-[var(--on)]'
                              : 'text-[var(--mut)] hover:text-[var(--tx)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('toggle');
                      onSetAlarmMasterSound(!alarmConfig.soundEnabled);
                    }}
                    aria-pressed={alarmConfig.soundEnabled}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold min-h-[44px] transition-colors whitespace-nowrap ${
                      alarmConfig.soundEnabled
                        ? 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)]'
                        : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)]'
                    }`}
                  >
                    {alarmConfig.soundEnabled ? (
                      <Volume2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {alarmConfig.soundEnabled
                        ? lang === 'ur'
                          ? 'آڈیو الارم: آن'
                          : 'Audible alarms: On'
                        : lang === 'ur'
                          ? 'آڈیو الارم: خاموش'
                          : 'Audible alarms: Muted'}
                    </span>
                  </button>

                  {alarmConfig.soundEnabled && (
                    <div className="flex items-center gap-2 flex-1 min-w-[200px] justify-end">
                      <select
                        aria-label={lang === 'ur' ? 'الارم کی آواز' : 'Alarm tone'}
                        value={alarmConfig.tone}
                        onChange={(e) => {
                          triggerHaptic('tap');
                          onSetAlarmTone(e.target.value as AlarmToneId);
                        }}
                        className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--tx)] min-h-[44px]"
                      >
                        {ALARM_TONES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {lang === 'ur' ? t.ur : t.en}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('tap');
                          onPreviewAlarmSound();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[44px] whitespace-nowrap"
                        aria-label={lang === 'ur' ? 'آواز سنیں' : 'Preview tone'}
                      >
                        <Play className="w-3.5 h-3.5 text-[var(--pri)]" />
                        <span>{lang === 'ur' ? 'سنیں' : 'Preview'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {alarmConfig.soundEnabled && (
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="alarm-volume-range"
                      className="text-xs font-medium text-[var(--mut)] whitespace-nowrap"
                    >
                      {lang === 'ur' ? 'آواز کی سطح' : 'Volume'}
                    </label>
                    <input
                      id="alarm-volume-range"
                      type="range"
                      min={20}
                      max={100}
                      step={5}
                      value={Math.round(alarmConfig.volume * 100)}
                      onChange={(e) => onSetAlarmVolume(Number(e.target.value) / 100)}
                      className="flex-1 accent-[var(--pri)] cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-[var(--tx)] tabular-nums w-9 text-end" dir="ltr">
                      {Math.round(alarmConfig.volume * 100)}%
                    </span>
                  </div>
                )}
              </div>

              {/* Per-Prayer Notification, Pre-Prayer Reminder & Audible Alarm Matrix */}
              {scheduledSlots.length > 0 && (
                <div className="pt-2 border-t border-[var(--bd)] divide-y divide-[var(--bd)]">
                  {scheduledSlots.map((slot) => {
                    const isAudioEffective =
                      slot.enabled && alarmConfig.soundEnabled && slot.audible;
                    return (
                      <div key={slot.key} className="py-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 min-h-[44px]">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-[var(--tx)]">
                                {lang === 'ur' ? slot.ur : slot.en}
                              </span>
                              <span
                                className="text-xs font-semibold text-[var(--mut)] tabular-nums"
                                dir="ltr"
                              >
                                {slot.prayerTime12}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--mut)] tabular-nums">
                              {!notificationsEnabled
                                ? lang === 'ur'
                                  ? 'ماسٹر شیڈولر بند ہے'
                                  : 'Master scheduler off'
                                : !slot.enabled && !slot.reminderEnabled
                                  ? lang === 'ur'
                                    ? 'اطلاع بند'
                                    : 'Disabled'
                                  : slot.enabled
                                    ? lang === 'ur'
                                      ? `${slot.isTomorrow ? 'کل' : 'آج'} ${slot.triggerTime12} · ${formatDurationShort(slot.msUntilTrigger)} میں${isAudioEffective ? ' · آڈیو' : ' · خاموش'}`
                                      : `${slot.isTomorrow ? 'Tomorrow' : 'Today'} ${slot.triggerTime12} · in ${formatDurationShort(slot.msUntilTrigger)}${isAudioEffective ? ' · Audible' : ' · Silent'}`
                                    : lang === 'ur'
                                      ? `صرف یاددہانی ${slot.reminderLeadMinutes} منٹ پہلے (${slot.reminderTrigger12})`
                                      : `Reminder only ${slot.reminderLeadMinutes}m before (${slot.reminderTrigger12})`}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Per-Prayer Pre-Prayer Reminder Toggle */}
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('toggle');
                                onTogglePrayerReminder(slot.key);
                              }}
                              aria-pressed={slot.reminderEnabled}
                              aria-label={
                                lang === 'ur'
                                  ? `${slot.ur} قبل از وقت یاددہانی`
                                  : `${slot.en} pre-prayer reminder`
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 h-11 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                                slot.reminderEnabled
                                  ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)] text-[var(--acc)]'
                                  : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--tx)]'
                              }`}
                            >
                              <Timer className="w-3.5 h-3.5 shrink-0" />
                              <span>{lang === 'ur' ? 'یاددہانی' : 'Reminder'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('toggle');
                                onTogglePrayerAlarmEnabled(slot.key);
                              }}
                              aria-pressed={slot.enabled}
                              aria-label={
                                lang === 'ur'
                                  ? `${slot.ur} نوٹیفکیشن`
                                  : `${slot.en} notification`
                              }
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                                slot.enabled
                                  ? 'border-[var(--pri)] bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)]'
                                  : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)]'
                              }`}
                            >
                              {slot.enabled ? (
                                <Bell className="w-4 h-4" />
                              ) : (
                                <BellOff className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={!slot.enabled || !alarmConfig.soundEnabled}
                              onClick={() => {
                                triggerHaptic('toggle');
                                onTogglePrayerAlarmAudible(slot.key);
                              }}
                              aria-pressed={isAudioEffective}
                              aria-label={
                                lang === 'ur'
                                  ? `${slot.ur} آڈیو الارم`
                                  : `${slot.en} audible alarm`
                              }
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                isAudioEffective
                                  ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)] text-[var(--acc)]'
                                  : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)]'
                              }`}
                            >
                              {isAudioEffective ? (
                                <Volume2 className="w-4 h-4" />
                              ) : (
                                <VolumeX className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {slot.reminderEnabled && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg)] px-3 py-2">
                            <span className="text-xs text-[var(--mut)] tabular-nums">
                              {lang === 'ur'
                                ? `یاددہانی وقت: ${slot.reminderTrigger12}`
                                : `Reminds at ${slot.reminderTrigger12}`}
                            </span>
                            <div
                              className="inline-flex items-center gap-1 p-0.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)]"
                              role="group"
                              aria-label={
                                lang === 'ur'
                                  ? `${slot.ur} یاددہانی کا پیشگی وقت`
                                  : `${slot.en} reminder lead time`
                              }
                            >
                              {([5, 10, 15] as const).map((mins) => {
                                const active = slot.reminderLeadMinutes === mins;
                                return (
                                  <button
                                    key={mins}
                                    type="button"
                                    onClick={() => {
                                      triggerHaptic('tap');
                                      onSetPrayerReminderLead(slot.key, mins);
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors min-h-[34px] tabular-nums whitespace-nowrap ${
                                      active
                                        ? 'bg-[var(--acc)] text-white'
                                        : 'text-[var(--mut)] hover:text-[var(--tx)]'
                                    }`}
                                  >
                                    {lang === 'ur' ? `${mins} منٹ` : `${mins}m before`}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-[var(--mut)] leading-relaxed px-1">
            {lang === 'ur'
              ? 'اوقات aladhan.com سے آپ کی لوکیشن کے مطابق آتے ہیں۔ مسجد کے اوقات سے تھوڑا فرق ہو سکتا ہے۔ کسی وقت پر دبائیں اور اپنی مسجد کا وقت لکھیں۔'
              : "Times come from aladhan.com for your location. Tap any prayer time to enter your masjid's exact jamaat time."}
          </p>
        </div>
      </div>

      {/* Edit Masjid Time Bottom Sheet */}
      {editingKey && editingPrayer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setEditingKey(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--card)] border border-[var(--bd)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-lg font-bold text-[var(--tx)]">
                  {lang === 'ur' ? editingPrayer.ur : editingPrayer.en}
                </h3>
                <p className="text-xs text-[var(--mut)] tabular-nums" dir="ltr">
                  {adjustedBaseTimes?.[editingKey] ? format12h(adjustedBaseTimes[editingKey], lang) : ''}
                </p>
              </div>
              <button
                onClick={() => {
                  triggerHaptic('tap');
                  setEditingKey(null);
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--mut)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--mut)] mb-4">
              {lang === 'ur'
                ? 'اپنی مسجد کے مطابق وقت لکھیں۔ باقی دنوں کے اوقات اسی فرق کے حساب سے خود بدلتے رہیں گے۔'
                : 'Enter your masjid time. Future days will automatically shift by the same difference.'}
            </p>

            <div className="flex items-center gap-2 mb-3">
              <input
                type="time"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="flex-1 rounded-xl border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--tx)] min-h-[44px]"
              />
              <button
                onClick={() => {
                  triggerHaptic('milestone');
                  onSaveOffset(editingKey, editValue);
                  setEditingKey(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-[var(--pri)] text-[var(--on)] text-sm font-semibold min-h-[44px]"
              >
                {lang === 'ur' ? 'محفوظ کریں' : 'Save'}
              </button>
            </div>

            {/* Per-Prayer Quick Reminder Setting inside Edit Sheet */}
            {(() => {
              const remSlot = scheduledSlots.find((s) => s.key === editingKey);
              if (!remSlot) return null;
              return (
                <div className="mb-3 pt-3 border-t border-[var(--bd)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--tx)] flex items-center gap-1.5">
                      <Timer className="w-3.5 h-3.5 text-[var(--acc)]" />
                      <span>
                        {lang === 'ur' ? 'قبل از نماز یاددہانی' : 'Pre-prayer reminder'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('toggle');
                        onTogglePrayerReminder(editingKey);
                      }}
                      aria-pressed={remSlot.reminderEnabled}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold min-h-[36px] ${
                        remSlot.reminderEnabled
                          ? 'border-[var(--acc)] bg-[color-mix(in_srgb,var(--acc)_14%,transparent)] text-[var(--acc)]'
                          : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)]'
                      }`}
                    >
                      {remSlot.reminderEnabled
                        ? lang === 'ur'
                          ? 'فعال'
                          : 'On'
                        : lang === 'ur'
                          ? 'بند'
                          : 'Off'}
                    </button>
                  </div>
                  {remSlot.reminderEnabled && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {([5, 10, 15] as const).map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            triggerHaptic('tap');
                            onSetPrayerReminderLead(editingKey, mins);
                          }}
                          className={`py-2 rounded-xl border text-xs font-semibold min-h-[38px] tabular-nums ${
                            remSlot.reminderLeadMinutes === mins
                              ? 'border-[var(--acc)] bg-[var(--acc)] text-white'
                              : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--tx)]'
                          }`}
                        >
                          {lang === 'ur' ? `${mins} منٹ پہلے` : `${mins}m before`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <button
              onClick={() => {
                triggerHaptic('reset');
                onResetOffset(editingKey);
                setEditingKey(null);
              }}
              className="w-full py-2.5 rounded-xl border border-[var(--bd)] text-sm font-medium text-[var(--tx)] min-h-[44px]"
            >
              {lang === 'ur' ? 'اصل حساب شدہ وقت پر واپس' : 'Reset to calculated time'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
