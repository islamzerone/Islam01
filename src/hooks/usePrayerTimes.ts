import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ASR_SCHOOLS, CITIES, PRAYER_METHODS, PRAYER_NAMES } from '../data/islamicData';
import type { Lang } from '../types/islam01';
import {
  playPrayerAlarmSound,
  stopPrayerAlarmSound,
  unlockPrayerAudio,
  type AlarmToneId,
} from '../utils/prayerAlarm';
import { getStore, setStore } from '../utils/storage';

interface CachedDay {
  t: Record<string, string>;
  tz?: string;
}

export interface NextPrayerState {
  key: string;
  label: string;
  time12: string;
  countdown: string;
  secondsLeft: number;
  isWithinTenMin: boolean;
  progressPct: number;
}

export interface SehriIftarState {
  phase: 'before_sehri' | 'fasting' | 'after_iftar';
  targetKey: 'sehri' | 'iftar';
  targetLabelUr: string;
  targetLabelEn: string;
  targetTime12: string;
  sehriTime12: string;
  iftarTime12: string;
  tomorrowSehriTime12: string;
  countdown: string;
  hoursLeft: number;
  minutesLeft: number;
  secondsLeftTotal: number;
  isUrgent: boolean;
  fastProgressPct: number;
}

export type ReminderLeadMinutes = 5 | 10 | 15;

export interface PrayerReminderSetting {
  enabled: boolean;
  leadMinutes: ReminderLeadMinutes;
}

export interface PrayerAlarmScheduleConfig {
  enabledPrayers: Record<string, boolean>;
  audiblePrayers: Record<string, boolean>;
  leadMinutes: 0 | 5 | 10 | 15;
  prayerReminders: Record<string, PrayerReminderSetting>;
  soundEnabled: boolean;
  tone: AlarmToneId;
  volume: number;
}

export interface ScheduledPrayerSlot {
  key: string;
  en: string;
  ur: string;
  prayerTimeHm: string;
  prayerTime12: string;
  triggerTimeHm: string;
  triggerTime12: string;
  enabled: boolean;
  audible: boolean;
  reminderEnabled: boolean;
  reminderLeadMinutes: ReminderLeadMinutes;
  reminderTriggerHm: string;
  reminderTrigger12: string;
  msUntilReminder: number;
  reminderIsTomorrow: boolean;
  msUntilTrigger: number;
  isTomorrow: boolean;
}

export interface ActivePrayerAlarm {
  key: string;
  label: string;
  time12: string;
  methodLabel: string;
  audible: boolean;
  isTest?: boolean;
  reminderLeadMinutes?: ReminderLeadMinutes;
}

const DEFAULT_ENABLED_PRAYERS: Record<string, boolean> = {
  Fajr: true,
  Sunrise: false,
  Dhuhr: true,
  Asr: true,
  Maghrib: true,
  Isha: true,
};

const DEFAULT_AUDIBLE_PRAYERS: Record<string, boolean> = {
  Fajr: true,
  Sunrise: false,
  Dhuhr: true,
  Asr: true,
  Maghrib: true,
  Isha: true,
};

const DEFAULT_PRAYER_REMINDERS: Record<string, PrayerReminderSetting> = {
  Fajr: { enabled: false, leadMinutes: 10 },
  Sunrise: { enabled: false, leadMinutes: 10 },
  Dhuhr: { enabled: false, leadMinutes: 10 },
  Asr: { enabled: false, leadMinutes: 10 },
  Maghrib: { enabled: false, leadMinutes: 10 },
  Isha: { enabled: false, leadMinutes: 10 },
};

function sanitizeReminderMap(
  raw?: Record<string, Partial<PrayerReminderSetting>>
): Record<string, PrayerReminderSetting> {
  const out: Record<string, PrayerReminderSetting> = {};
  Object.keys(DEFAULT_PRAYER_REMINDERS).forEach((k) => {
    const entry = raw?.[k];
    const lead: ReminderLeadMinutes =
      entry?.leadMinutes === 5 || entry?.leadMinutes === 10 || entry?.leadMinutes === 15
        ? entry.leadMinutes
        : 10;
    out[k] = {
      enabled: Boolean(entry?.enabled),
      leadMinutes: lead,
    };
  });
  return out;
}

function readAlarmConfig(): PrayerAlarmScheduleConfig {
  const defaults: PrayerAlarmScheduleConfig = {
    enabledPrayers: { ...DEFAULT_ENABLED_PRAYERS },
    audiblePrayers: { ...DEFAULT_AUDIBLE_PRAYERS },
    leadMinutes: 0,
    prayerReminders: sanitizeReminderMap(),
    soundEnabled: true,
    tone: 'adhan_chime',
    volume: 0.8,
  };
  try {
    const raw = getStore('palarm');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PrayerAlarmScheduleConfig>;
    const lead =
      parsed.leadMinutes === 5 || parsed.leadMinutes === 10 || parsed.leadMinutes === 15
        ? parsed.leadMinutes
        : 0;
    const tone: AlarmToneId =
      parsed.tone === 'gentle_bell' || parsed.tone === 'classic_alarm'
        ? parsed.tone
        : 'adhan_chime';
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0.2, parsed.volume))
        : 0.8;
    return {
      enabledPrayers: { ...DEFAULT_ENABLED_PRAYERS, ...(parsed.enabledPrayers || {}) },
      audiblePrayers: { ...DEFAULT_AUDIBLE_PRAYERS, ...(parsed.audiblePrayers || {}) },
      leadMinutes: lead,
      prayerReminders: sanitizeReminderMap(parsed.prayerReminders),
      soundEnabled: parsed.soundEnabled !== false,
      tone,
      volume,
    };
  } catch {
    return defaults;
  }
}

function addMinutes(hm: string, delta: number): string {
  const [h, m] = hm.split(':').map(Number);
  const total = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function format12h(hm: string, lang: Lang = 'en'): string {
  if (!hm) return '--:--';
  const [h, m] = hm.split(':').map(Number);
  const period = lang === 'ur' ? (h < 12 ? 'صبح' : 'شام') : h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${period}`;
}

function formatClock(d: Date, lang: Lang = 'en'): string {
  const h = d.getHours();
  const period = lang === 'ur' ? (h < 12 ? 'صبح' : 'شام') : h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')} ${period}`;
}

function dateKey(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function makeTimeForDay(hm: string, dayOffset: number, base: Date): Date {
  const [h, m] = hm.split(':').map(Number);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, h, m, 0);
}

export interface GpsCoords {
  lat: number;
  lng: number;
}

export interface CustomCityInput {
  city: string;
  country: string;
}

export type PrayerLocationMode = 'gps' | 'city' | 'custom';

function readStoredCoords(): GpsCoords | null {
  const latRaw = getStore('plat');
  const lngRaw = getStore('plng');
  if (!latRaw || !lngRaw) return null;
  const lat = parseFloat(latRaw);
  const lng = parseFloat(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function usePrayerTimes(lang: Lang, globalOffsets: Record<string, number>) {
  const [cityIndex, setCityIndexState] = useState<number>(() => Number(getStore('city')) || 0);
  const [mode, setModeState] = useState<PrayerLocationMode>(() => {
    const saved = getStore('pm');
    if (saved === 'gps' || saved === 'custom') return saved;
    return 'city';
  });
  const [coords, setCoordsState] = useState<GpsCoords | null>(() => readStoredCoords());
  const [gpsPlaceName, setGpsPlaceName] = useState<string>(() => getStore('pgpslabel') || '');
  const [customCity, setCustomCityState] = useState<CustomCityInput>(() => ({
    city: getStore('pcustcity') || '',
    country: getStore('pcustcountry') || '',
  }));
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  const [method, setMethodState] = useState<string>(() => getStore('pmeth') || '1');
  const [asrSchool, setAsrSchoolState] = useState<string>(() => getStore('pasr') || '1');
  const [userOffsets, setUserOffsetsState] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(getStore('poff') || '{}');
    } catch {
      return {};
    }
  });

  const [timezone, setTimezone] = useState<string>(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone
  );
  const [baseTimes, setBaseTimes] = useState<Record<string, string> | null>(null);
  const [tomorrowFajr, setTomorrowFajr] = useState<{ dateStr: string; hm: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [nowTick, setNowTick] = useState(() => new Date());
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    if (getStore('pnotif') !== '1') return false;
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission !== 'denied';
    }
    return true;
  });
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [alarmConfig, setAlarmConfigState] = useState<PrayerAlarmScheduleConfig>(() =>
    readAlarmConfig()
  );
  const [activeAlarm, setActiveAlarm] = useState<ActivePrayerAlarm | null>(null);

  const lastNotifiedRef = useRef<string>('');
  const snoozeTimerRef = useRef<number | null>(null);

  const updateAlarmConfig = useCallback(
    (updater: (prev: PrayerAlarmScheduleConfig) => PrayerAlarmScheduleConfig) => {
      setAlarmConfigState((prev) => {
        const next = updater(prev);
        setStore('palarm', JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const methodLabel = useMemo(() => {
    const found = PRAYER_METHODS.find(([id]) => id === method);
    if (found) return lang === 'ur' ? found[2] : found[1];
    return lang === 'ur' ? `طریقہ ${method}` : `Method ${method}`;
  }, [method, lang]);

  const asrSchoolLabel = useMemo(() => {
    const found = ASR_SCHOOLS.find(([id]) => id === asrSchool);
    if (found) return lang === 'ur' ? found[2] : found[1];
    return lang === 'ur' ? 'حنفی' : 'Hanafi';
  }, [asrSchool, lang]);

  const nowInTz = useMemo(() => {
    try {
      return new Date(nowTick.toLocaleString('en-US', { timeZone: timezone }));
    } catch {
      return nowTick;
    }
  }, [nowTick, timezone]);

  const times = useMemo(() => {
    if (!baseTimes) return null;
    const result: Record<string, string> = {};
    PRAYER_NAMES.forEach(({ key }) => {
      const gOff = globalOffsets[key] || 0;
      const uOff = userOffsets[key] || 0;
      result[key] = addMinutes(baseTimes[key], gOff + uOff);
    });
    return result;
  }, [baseTimes, globalOffsets, userOffsets]);

  const adjustedBaseTimes = useMemo(() => {
    if (!baseTimes) return null;
    const result: Record<string, string> = {};
    PRAYER_NAMES.forEach(({ key }) => {
      const gOff = globalOffsets[key] || 0;
      result[key] = addMinutes(baseTimes[key], gOff);
    });
    return result;
  }, [baseTimes, globalOffsets]);

  const resolvePlaceName = useCallback(async (lat: number, lng: number, currentLang: Lang) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=${currentLang === 'ur' ? 'ur' : 'en'}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (!res.ok) return;
      const data = await res.json();
      const city = data.city || data.locality || data.principalSubdivision || '';
      const country = data.countryName || '';
      const label = [city, country].filter(Boolean).join(', ');
      if (label) {
        setGpsPlaceName(label);
        setStore('pgpslabel', label);
      }
    } catch {
      // Optional enrichment only; coordinates remain displayed
    }
  }, []);

  const fetchDay = useCallback(
    async (
      d: Date,
      currentMode = mode,
      currentCity = cityIndex,
      currentMethod = method,
      currentAsr = asrSchool,
      currentCoords = coords,
      currentCustom = customCity
    ): Promise<CachedDay> => {
      const ds = dateKey(d);
      const useGps = currentMode === 'gps' && currentCoords !== null;
      const useCustom = currentMode === 'custom' && currentCustom.city.trim().length > 0;

      const prefix = useGps
        ? `g${currentCoords.lat.toFixed(3)}_${currentCoords.lng.toFixed(3)}_${currentMethod}${currentAsr}_`
        : useCustom
          ? `m${currentCustom.city.trim().toLowerCase()}_${currentCustom.country.trim().toLowerCase()}_${currentMethod}${currentAsr}_`
          : `c${CITIES[currentCity]?.[0] || 'Karachi'}_${currentMethod}${currentAsr}_`;

      const cached = getStore(prefix + ds);
      if (cached) {
        try {
          return JSON.parse(cached) as CachedDay;
        } catch {
          // continue to fetch
        }
      }

      const y = d.getFullYear();
      const mo = d.getMonth() + 1;
      let url = 'https://api.aladhan.com/v1/';
      if (useGps) {
        url += `calendar/${y}/${mo}?latitude=${currentCoords.lat}&longitude=${currentCoords.lng}`;
      } else if (useCustom) {
        url += `calendarByCity/${y}/${mo}?city=${encodeURIComponent(currentCustom.city.trim())}&country=${encodeURIComponent(currentCustom.country.trim())}`;
      } else {
        const c = CITIES[currentCity] || CITIES[0];
        url += `calendarByCity/${y}/${mo}?city=${encodeURIComponent(c[0])}&country=${encodeURIComponent(c[1])}`;
      }
      url += `&method=${currentMethod}&school=${currentAsr}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Network error');
      const json = await res.json();
      if (!Array.isArray(json.data) || json.data.length === 0) {
        throw new Error('City not found');
      }
      let hit: CachedDay | null = null;
      json.data.forEach(
        (item: {
          timings: Record<string, string>;
          meta?: { timezone?: string };
          date: { gregorian: { date: string } };
        }) => {
          const entry: CachedDay = { t: item.timings, tz: item.meta?.timezone };
          setStore(prefix + item.date.gregorian.date, JSON.stringify(entry));
          if (item.date.gregorian.date === ds) hit = entry;
        }
      );
      if (!hit) throw new Error('Date missing');
      return hit;
    },
    [mode, cityIndex, method, asrSchool, coords, customCity]
  );

  const loadTimes = useCallback(
    async (askGps = false) => {
      if (askGps && !getStore('pm') && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setStore('pm', 'gps');
            setStore('plat', String(nextCoords.lat));
            setStore('plng', String(nextCoords.lng));
            setCoordsState(nextCoords);
            setModeState('gps');
            resolvePlaceName(nextCoords.lat, nextCoords.lng, lang);
          },
          () => {
            setStore('pm', 'city');
            setModeState('city');
          },
          { timeout: 9000, maximumAge: 3600000 }
        );
      }

      setLoading(true);
      setError('');
      try {
        const d0 = new Date();
        const r = await fetchDay(d0);
        if (r.tz) setTimezone(r.tz);
        const clean: Record<string, string> = {};
        PRAYER_NAMES.forEach(({ key }) => {
          clean[key] = (r.t[key] || '00:00').split(' ')[0];
        });
        setBaseTimes(clean);

        const tm = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 1);
        fetchDay(tm)
          .then((tr) => {
            setTomorrowFajr({
              dateStr: dateKey(tm),
              hm: (tr.t.Fajr || clean.Fajr).split(' ')[0],
            });
          })
          .catch(() => {});
      } catch {
        setError(
          mode === 'custom'
            ? lang === 'ur'
              ? 'اس شہر کے اوقات نہیں مل سکے۔ نام کی املا چیک کریں یا ملک کا نام شامل کریں۔'
              : 'Could not find prayer times for that city. Check the spelling or add a country.'
            : lang === 'ur'
              ? 'اوقات لوڈ نہیں ہو سکے۔ انٹرنیٹ چیک کریں۔'
              : 'Could not load prayer times. Check your internet.'
        );
      } finally {
        setLoading(false);
      }
    },
    [fetchDay, lang, mode, resolvePlaceName]
  );

  useEffect(() => {
    loadTimes(!getStore('pm'));
  }, [mode, cityIndex, method, asrSchool, coords, customCity, loadTimes]);

  useEffect(() => {
    const id = setInterval(() => setNowTick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const nextPrayer: NextPrayerState | null = useMemo(() => {
    if (!times) return null;
    const prayers = PRAYER_NAMES.filter((p) => p.key !== 'Sunrise').map((p) => ({
      key: p.key,
      label: lang === 'ur' ? p.ur : p.en,
      date: makeTimeForDay(times[p.key], 0, nowInTz),
    }));

    const idx = prayers.findIndex((x) => x.date > nowInTz);
    let target = prayers[idx];
    let prevDate: Date;

    if (idx < 0) {
      const tm = new Date(nowInTz.getFullYear(), nowInTz.getMonth(), nowInTz.getDate() + 1);
      const dk = dateKey(tm);
      const fajrHm = tomorrowFajr?.dateStr === dk ? tomorrowFajr.hm : times.Fajr;
      target = {
        key: 'Fajr',
        label: lang === 'ur' ? 'فجر (کل)' : 'Fajr (tomorrow)',
        date: makeTimeForDay(fajrHm, 1, nowInTz),
      };
      prevDate = prayers[prayers.length - 1].date;
    } else {
      prevDate =
        idx > 0
          ? prayers[idx - 1].date
          : new Date(prayers[prayers.length - 1].date.getTime() - 86400000);
    }

    const leftMs = Math.max(0, target.date.getTime() - nowInTz.getTime());
    const totalMs = Math.max(1, target.date.getTime() - prevDate.getTime());
    const pct = Math.min(100, Math.max(0, (100 * (nowInTz.getTime() - prevDate.getTime())) / totalMs));
    const totalSec = Math.max(0, Math.ceil(leftMs / 1000));
    const pad = (n: number) => String(n).padStart(2, '0');

    return {
      key: target.key,
      label: target.label,
      time12: format12h(
        `${target.date.getHours()}:${String(target.date.getMinutes()).padStart(2, '0')}`,
        lang
      ),
      countdown: `${pad(Math.floor(totalSec / 3600))}:${pad(Math.floor((totalSec % 3600) / 60))}:${pad(totalSec % 60)}`,
      secondsLeft: totalSec,
      isWithinTenMin: totalSec < 600,
      progressPct: pct,
    };
  }, [times, nowInTz, tomorrowFajr, lang]);

  const sehriIftar: SehriIftarState | null = useMemo(() => {
    if (!times) return null;
    const sehriHm = times.Fajr;
    const iftarHm = times.Maghrib;
    if (!sehriHm || !iftarHm) return null;

    const tm = new Date(nowInTz.getFullYear(), nowInTz.getMonth(), nowInTz.getDate() + 1);
    const tomorrowDk = dateKey(tm);
    const tomorrowFajrHm =
      tomorrowFajr?.dateStr === tomorrowDk
        ? addMinutes(tomorrowFajr.hm, (globalOffsets.Fajr || 0) + (userOffsets.Fajr || 0))
        : sehriHm;

    const sehriToday = makeTimeForDay(sehriHm, 0, nowInTz);
    const iftarToday = makeTimeForDay(iftarHm, 0, nowInTz);
    const sehriTomorrow = makeTimeForDay(tomorrowFajrHm, 1, nowInTz);

    let phase: SehriIftarState['phase'] = 'before_sehri';
    let targetKey: SehriIftarState['targetKey'] = 'sehri';
    let targetDate = sehriToday;
    let targetLabelUr = 'اختتامِ سحری تک';
    let targetLabelEn = 'Until Sehri Ends';
    let targetTime12 = format12h(sehriHm, lang);
    let fastProgressPct = 0;

    if (nowInTz < sehriToday) {
      phase = 'before_sehri';
      targetKey = 'sehri';
      targetDate = sehriToday;
      targetLabelUr = 'اختتامِ سحری تک';
      targetLabelEn = 'Until Sehri Ends';
      targetTime12 = format12h(sehriHm, lang);
      fastProgressPct = 0;
    } else if (nowInTz < iftarToday) {
      phase = 'fasting';
      targetKey = 'iftar';
      targetDate = iftarToday;
      targetLabelUr = 'افطار تک باقی وقت';
      targetLabelEn = 'Until Iftar';
      targetTime12 = format12h(iftarHm, lang);
      const span = Math.max(1, iftarToday.getTime() - sehriToday.getTime());
      fastProgressPct = Math.min(
        100,
        Math.max(0, ((nowInTz.getTime() - sehriToday.getTime()) / span) * 100)
      );
    } else {
      phase = 'after_iftar';
      targetKey = 'sehri';
      targetDate = sehriTomorrow;
      targetLabelUr = 'کل کی سحری تک';
      targetLabelEn = "Until Tomorrow's Sehri";
      targetTime12 = format12h(tomorrowFajrHm, lang);
      fastProgressPct = 100;
    }

    const totalSec = Math.max(0, Math.ceil((targetDate.getTime() - nowInTz.getTime()) / 1000));
    const hoursLeft = Math.floor(totalSec / 3600);
    const minutesLeft = Math.floor((totalSec % 3600) / 60);
    const secsLeft = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');

    return {
      phase,
      targetKey,
      targetLabelUr,
      targetLabelEn,
      targetTime12,
      sehriTime12: format12h(sehriHm, lang),
      iftarTime12: format12h(iftarHm, lang),
      tomorrowSehriTime12: format12h(tomorrowFajrHm, lang),
      countdown: `${pad(hoursLeft)}:${pad(minutesLeft)}:${pad(secsLeft)}`,
      hoursLeft,
      minutesLeft,
      secondsLeftTotal: totalSec,
      isUrgent: totalSec <= 900,
      fastProgressPct,
    };
  }, [times, tomorrowFajr, nowInTz, globalOffsets, userOffsets, lang]);

  // Scheduled alarm & per-prayer reminder slots locked to calculated prayer times, method, Asr school & offsets
  const scheduledSlots: ScheduledPrayerSlot[] = useMemo(() => {
    if (!times) return [];
    const tm = new Date(nowInTz.getFullYear(), nowInTz.getMonth(), nowInTz.getDate() + 1);
    const tomorrowDk = dateKey(tm);

    return PRAYER_NAMES.map((p) => {
      const prayerHm = times[p.key];
      const triggerTodayHm = addMinutes(prayerHm, -alarmConfig.leadMinutes);
      let targetDate = makeTimeForDay(triggerTodayHm, 0, nowInTz);
      let effectivePrayerHm = prayerHm;
      let effectiveTriggerHm = triggerTodayHm;
      let isTomorrow = false;

      if (targetDate <= nowInTz) {
        isTomorrow = true;
        if (p.key === 'Fajr' && tomorrowFajr?.dateStr === tomorrowDk) {
          const gOff = globalOffsets.Fajr || 0;
          const uOff = userOffsets.Fajr || 0;
          effectivePrayerHm = addMinutes(tomorrowFajr.hm, gOff + uOff);
          effectiveTriggerHm = addMinutes(effectivePrayerHm, -alarmConfig.leadMinutes);
        }
        targetDate = makeTimeForDay(effectiveTriggerHm, 1, nowInTz);
      }

      const remSetting = alarmConfig.prayerReminders[p.key] || {
        enabled: false,
        leadMinutes: 10 as ReminderLeadMinutes,
      };
      const remTodayHm = addMinutes(prayerHm, -remSetting.leadMinutes);
      let remTargetDate = makeTimeForDay(remTodayHm, 0, nowInTz);
      let effectiveReminderHm = remTodayHm;
      let reminderIsTomorrow = false;

      if (remTargetDate <= nowInTz) {
        reminderIsTomorrow = true;
        const tomorrowBaseHm =
          p.key === 'Fajr' && tomorrowFajr?.dateStr === tomorrowDk
            ? addMinutes(tomorrowFajr.hm, (globalOffsets.Fajr || 0) + (userOffsets.Fajr || 0))
            : prayerHm;
        effectiveReminderHm = addMinutes(tomorrowBaseHm, -remSetting.leadMinutes);
        remTargetDate = makeTimeForDay(effectiveReminderHm, 1, nowInTz);
      }

      const msUntilTrigger = Math.max(0, targetDate.getTime() - nowInTz.getTime());
      const msUntilReminder = Math.max(0, remTargetDate.getTime() - nowInTz.getTime());

      return {
        key: p.key,
        en: p.en,
        ur: p.ur,
        prayerTimeHm: effectivePrayerHm,
        prayerTime12: format12h(effectivePrayerHm, lang),
        triggerTimeHm: effectiveTriggerHm,
        triggerTime12: format12h(effectiveTriggerHm, lang),
        enabled: Boolean(alarmConfig.enabledPrayers[p.key]),
        audible: Boolean(alarmConfig.audiblePrayers[p.key]),
        reminderEnabled: remSetting.enabled,
        reminderLeadMinutes: remSetting.leadMinutes,
        reminderTriggerHm: effectiveReminderHm,
        reminderTrigger12: format12h(effectiveReminderHm, lang),
        msUntilReminder,
        reminderIsTomorrow,
        msUntilTrigger,
        isTomorrow,
      };
    });
  }, [times, nowInTz, tomorrowFajr, alarmConfig, globalOffsets, userOffsets, lang]);

  const nextScheduledSlot = useMemo(() => {
    const active = scheduledSlots.filter((s) => s.enabled);
    if (active.length === 0) return null;
    return active.reduce((best, cur) => (cur.msUntilTrigger < best.msUntilTrigger ? cur : best));
  }, [scheduledSlots]);

  const setCity = (idx: number) => {
    setStore('pm', 'city');
    setStore('city', String(idx));
    setCityIndexState(idx);
    setLocationError('');
    setModeState('city');
  };

  const setCustomLocation = (city: string, country = '') => {
    const cleanCity = city.trim();
    const cleanCountry = country.trim();
    if (!cleanCity) return;
    setStore('pm', 'custom');
    setStore('pcustcity', cleanCity);
    setStore('pcustcountry', cleanCountry);
    setCustomCityState({ city: cleanCity, country: cleanCountry });
    setLocationError('');
    setModeState('custom');
  };

  const requestGps = (onDenied?: (reason?: string) => void, onSuccess?: (c: GpsCoords) => void) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const msg =
        lang === 'ur'
          ? 'آپ کا براؤزر لوکیشن کو سپورٹ نہیں کرتا۔ براہ کرم نیچے اپنا شہر منتخب کریں یا لکھیں۔'
          : 'Geolocation is not supported by your browser. Please select or enter your city below.';
      setLocationError(msg);
      onDenied?.(msg);
      return;
    }

    setDetectingLocation(true);
    setLocationError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setStore('pm', 'gps');
        setStore('plat', String(nextCoords.lat));
        setStore('plng', String(nextCoords.lng));
        setGpsPlaceName('');
        setStore('pgpslabel', '');
        setCoordsState(nextCoords);
        setModeState('gps');
        setDetectingLocation(false);
        setLocationError('');
        resolvePlaceName(nextCoords.lat, nextCoords.lng, lang);
        onSuccess?.(nextCoords);
      },
      (err) => {
        let msg: string;
        if (err.code === 1) {
          msg =
            lang === 'ur'
              ? 'لوکیشن کی اجازت نہیں ملی۔ براہ کرم نیچے سے اپنا شہر منتخب کریں یا دستی طور پر لکھیں۔'
              : 'Location permission denied. Select a city or enter your city manually below.';
        } else if (err.code === 3) {
          msg =
            lang === 'ur'
              ? 'لوکیشن معلوم کرنے میں زیادہ وقت لگ گیا۔ براہ کرم نیچے شہر منتخب کریں یا لکھیں۔'
              : 'Location request timed out. Please select or type your city manually below.';
        } else {
          msg =
            lang === 'ur'
              ? 'آپ کی لوکیشن معلوم نہیں ہو سکی۔ براہ کرم نیچے شہر منتخب کریں یا لکھیں۔'
              : 'Unable to determine your location. Please select or type your city manually below.';
        }
        setDetectingLocation(false);
        setLocationError(msg);
        onDenied?.(msg);
      },
      { timeout: 12000, enableHighAccuracy: true, maximumAge: 60000 }
    );
  };

  const setMethod = (val: string) => {
    setStore('pmeth', val);
    setMethodState(val);
  };

  const setAsrSchool = (val: string) => {
    setStore('pasr', val);
    setAsrSchoolState(val);
  };

  const savePrayerOffset = (key: string, customHm: string) => {
    if (!adjustedBaseTimes || !adjustedBaseTimes[key]) return;
    const [h, m] = customHm.split(':').map(Number);
    const [h0, m0] = adjustedBaseTimes[key].split(':').map(Number);
    let diff = h * 60 + m - (h0 * 60 + m0);
    if (diff > 720) diff -= 1440;
    if (diff < -720) diff += 1440;
    const next = { ...userOffsets, [key]: diff };
    setStore('poff', JSON.stringify(next));
    setUserOffsetsState(next);
  };

  const resetPrayerOffset = (key: string) => {
    const next = { ...userOffsets };
    delete next[key];
    setStore('poff', JSON.stringify(next));
    setUserOffsetsState(next);
  };

  const locationLabel =
    mode === 'gps' && coords
      ? gpsPlaceName || (lang === 'ur' ? 'موجودہ لوکیشن' : 'Detected location')
      : mode === 'custom' && customCity.city
        ? customCity.country
          ? `${customCity.city}, ${customCity.country}`
          : customCity.city
        : lang === 'ur'
          ? CITIES[cityIndex]?.[2] || 'کراچی'
          : CITIES[cityIndex]?.[0] || 'Karachi';

  const fireVisualNotification = useCallback(
    async (title: string, body: string, tag = 'islam01-prayer-alert', onVisualToast?: (msg: string) => void) => {
      let sentNative = false;
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            const reg = await navigator.serviceWorker.ready;
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              tag,
              requireInteraction: true,
            });
            sentNative = true;
          } else {
            new Notification(title, {
              body,
              icon: '/pwa-192x192.png',
              tag,
            });
            sentNative = true;
          }
        } catch {
          try {
            new Notification(title, {
              body,
              icon: '/pwa-192x192.png',
              tag,
            });
            sentNative = true;
          } catch {
            // Restricted context (e.g. mobile webview without SW showNotification)
          }
        }
      }
      if (!sentNative || onVisualToast) {
        onVisualToast?.(`${title} — ${body}`);
      }
    },
    []
  );

  const triggerScheduledAlarm = useCallback(
    (
      slot: {
        key: string;
        en: string;
        ur: string;
        prayerTime12: string;
        audible: boolean;
      },
      isTest = false,
      onVisualToast?: (msg: string) => void,
      reminderLeadMinutes?: ReminderLeadMinutes
    ) => {
      const label = lang === 'ur' ? slot.ur : slot.en;
      const shouldPlayAudio = alarmConfig.soundEnabled && slot.audible;
      const leadNote =
        reminderLeadMinutes !== undefined
          ? lang === 'ur'
            ? ` (${reminderLeadMinutes} منٹ قبل یاددہانی)`
            : ` (${reminderLeadMinutes}m pre-prayer reminder)`
          : !isTest && alarmConfig.leadMinutes > 0
            ? lang === 'ur'
              ? ` (${alarmConfig.leadMinutes} منٹ پہلے)`
              : ` (${alarmConfig.leadMinutes}m reminder)`
            : '';

      const title = isTest
        ? lang === 'ur'
          ? `آزمائشی نماز الارم: ${label}`
          : `Test Prayer Alarm: ${label}`
        : reminderLeadMinutes !== undefined
          ? lang === 'ur'
            ? `نماز کی یاددہانی: ${label} میں ${reminderLeadMinutes} منٹ باقی`
            : `Prayer Reminder: ${label} in ${reminderLeadMinutes} min`
          : lang === 'ur'
            ? `نماز کا وقت: ${label}${leadNote}`
            : `Prayer Time: ${label}${leadNote}`;

      const body = `${locationLabel} · ${slot.prayerTime12} · ${methodLabel}`;

      setActiveAlarm({
        key: slot.key,
        label,
        time12: slot.prayerTime12,
        methodLabel,
        audible: shouldPlayAudio,
        isTest,
        reminderLeadMinutes,
      });

      if (shouldPlayAudio) {
        const toneToPlay = reminderLeadMinutes !== undefined ? 'gentle_bell' : alarmConfig.tone;
        void playPrayerAlarmSound(toneToPlay, alarmConfig.volume, isTest ? 2 : 2);
      }

      const tag =
        reminderLeadMinutes !== undefined
          ? `islam01-prayer-rem-${slot.key}`
          : `islam01-prayer-${slot.key}`;
      void fireVisualNotification(title, body, tag, onVisualToast);
    },
    [alarmConfig.leadMinutes, alarmConfig.soundEnabled, alarmConfig.tone, alarmConfig.volume, fireVisualNotification, lang, locationLabel, methodLabel]
  );

  // Exact browser setTimeout scheduler locked to calculated prayer times, alarms & per-prayer reminders
  useEffect(() => {
    if (!notificationsEnabled || !times) return;
    const timers: number[] = [];

    scheduledSlots.forEach((slot) => {
      if (slot.enabled && !slot.isTomorrow && slot.msUntilTrigger > 0 && slot.msUntilTrigger <= 86400000) {
        const tid = window.setTimeout(() => {
          const todayStr = dateKey(nowInTz);
          const stamp = `${todayStr}_${slot.key}_${method}_${asrSchool}_${slot.triggerTimeHm}`;
          if (lastNotifiedRef.current !== stamp) {
            lastNotifiedRef.current = stamp;
            triggerScheduledAlarm(slot);
          }
        }, slot.msUntilTrigger + 120);
        timers.push(tid);
      }

      if (
        slot.reminderEnabled &&
        !slot.reminderIsTomorrow &&
        slot.msUntilReminder > 0 &&
        slot.msUntilReminder <= 86400000
      ) {
        const rid = window.setTimeout(() => {
          const todayStr = dateKey(nowInTz);
          const stamp = `${todayStr}_${slot.key}_rem_${slot.reminderLeadMinutes}_${slot.reminderTriggerHm}`;
          if (lastNotifiedRef.current !== stamp) {
            lastNotifiedRef.current = stamp;
            triggerScheduledAlarm(slot, false, undefined, slot.reminderLeadMinutes);
          }
        }, slot.msUntilReminder + 120);
        timers.push(rid);
      }
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [notificationsEnabled, times, scheduledSlots, method, asrSchool, nowInTz, triggerScheduledAlarm]);

  // 1-second & wake-from-background fallback check so throttled tabs still fire accurately
  useEffect(() => {
    if (!notificationsEnabled || !times) return;
    const pad = (n: number) => String(n).padStart(2, '0');
    const currentHm = `${pad(nowInTz.getHours())}:${pad(nowInTz.getMinutes())}`;
    const todayStr = dateKey(nowInTz);

    PRAYER_NAMES.forEach((p) => {
      const prayerHm = times[p.key];
      if (alarmConfig.enabledPrayers[p.key]) {
        const triggerHm = addMinutes(prayerHm, -alarmConfig.leadMinutes);
        if (triggerHm === currentHm) {
          const stamp = `${todayStr}_${p.key}_${method}_${asrSchool}_${triggerHm}`;
          if (lastNotifiedRef.current !== stamp) {
            lastNotifiedRef.current = stamp;
            triggerScheduledAlarm({
              key: p.key,
              en: p.en,
              ur: p.ur,
              prayerTime12: format12h(prayerHm, lang),
              audible: Boolean(alarmConfig.audiblePrayers[p.key]),
            });
          }
        }
      }

      const rem = alarmConfig.prayerReminders[p.key];
      if (rem?.enabled) {
        const remHm = addMinutes(prayerHm, -rem.leadMinutes);
        if (remHm === currentHm) {
          const stamp = `${todayStr}_${p.key}_rem_${rem.leadMinutes}_${remHm}`;
          if (lastNotifiedRef.current !== stamp) {
            lastNotifiedRef.current = stamp;
            triggerScheduledAlarm(
              {
                key: p.key,
                en: p.en,
                ur: p.ur,
                prayerTime12: format12h(prayerHm, lang),
                audible: Boolean(alarmConfig.audiblePrayers[p.key]),
              },
              false,
              undefined,
              rem.leadMinutes
            );
          }
        }
      }
    });
  }, [
    notificationsEnabled,
    times,
    nowInTz,
    alarmConfig.enabledPrayers,
    alarmConfig.audiblePrayers,
    alarmConfig.leadMinutes,
    alarmConfig.prayerReminders,
    method,
    asrSchool,
    lang,
    triggerScheduledAlarm,
  ]);

  const requestBrowserNotificationPermission = useCallback(
    async (onVisualToast?: (msg: string) => void): Promise<NotificationPermission | 'unsupported'> => {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        setNotificationPermission('unsupported');
        return 'unsupported';
      }
      let perm = Notification.permission;
      if (perm === 'default') {
        try {
          perm = await Notification.requestPermission();
        } catch {
          perm = 'denied';
        }
      }
      setNotificationPermission(perm);
      if (perm === 'granted') {
        onVisualToast?.(
          lang === 'ur' ? 'براؤزر نوٹیفکیشن کی اجازت مل گئی' : 'Browser notifications allowed'
        );
      } else if (perm === 'denied') {
        onVisualToast?.(
          lang === 'ur'
            ? 'براؤزر میں نوٹیفکیشن بلاک ہیں۔ سائٹ سیٹنگز سے اجازت دیں۔'
            : 'Browser notifications blocked in site settings — in-app audible alarms will still play.'
        );
      }
      return perm;
    },
    [lang]
  );

  const toggleNotifications = useCallback(
    async (onVisualToast?: (msg: string) => void) => {
      void unlockPrayerAudio();
      if (notificationsEnabled) {
        setNotificationsEnabled(false);
        setStore('pnotif', '0');
        stopPrayerAlarmSound();
        setActiveAlarm(null);
        onVisualToast?.(
          lang === 'ur' ? 'نماز کا شیڈولر بند کر دیا گیا' : 'Prayer notification scheduler disabled'
        );
        return;
      }

      if (typeof window === 'undefined' || !('Notification' in window)) {
        setNotificationPermission('unsupported');
        setNotificationsEnabled(true);
        setStore('pnotif', '1');
        onVisualToast?.(
          lang === 'ur'
            ? 'الارم شیڈولر فعال ہو گیا (ان ایپ آڈیو و بصری الرٹ)'
            : 'Alarm scheduler enabled (in-app audible & visual alert)'
        );
        return;
      }

      const permission = await requestBrowserNotificationPermission();
      setNotificationsEnabled(true);
      setStore('pnotif', '1');

      if (permission === 'granted') {
        const nextLabel = nextPrayer ? `${nextPrayer.label} (${nextPrayer.time12})` : '';
        const title = lang === 'ur' ? 'نماز شیڈولر فعال ہے' : 'Prayer Scheduler Enabled';
        const body = nextLabel
          ? lang === 'ur'
            ? `اگلی نماز: ${nextLabel} · ${methodLabel}`
            : `Next prayer: ${nextLabel} · ${methodLabel}`
          : lang === 'ur'
            ? `حساب کا طریقہ: ${methodLabel}`
            : `Using ${methodLabel}`;
        void fireVisualNotification(title, body, 'islam01-prayer-enabled', onVisualToast);
      } else if (permission === 'denied') {
        onVisualToast?.(
          lang === 'ur'
            ? 'ان ایپ آڈیو الارم فعال ہیں (براؤزر نوٹیفکیشن سائٹ سیٹنگز سے بند ہیں)'
            : 'In-app audible alarms enabled (browser notifications blocked in site settings)'
        );
      } else {
        onVisualToast?.(
          lang === 'ur' ? 'نماز کی اطلاعات فعال ہو گئیں' : 'Prayer notifications enabled'
        );
      }
    },
    [
      notificationsEnabled,
      requestBrowserNotificationPermission,
      lang,
      nextPrayer,
      methodLabel,
      fireVisualNotification,
    ]
  );

  const simulateNotification = useCallback(
    (onVisualToast?: (msg: string) => void) => {
      void unlockPrayerAudio();
      const fallbackSlot = PRAYER_NAMES[0];
      const targetMeta =
        PRAYER_NAMES.find((p) => p.key === (nextScheduledSlot?.key || nextPrayer?.key)) ||
        fallbackSlot;
      const targetTime12 =
        nextScheduledSlot?.prayerTime12 ||
        nextPrayer?.time12 ||
        format12h(times?.[targetMeta.key] || '05:00', lang);

      triggerScheduledAlarm(
        {
          key: targetMeta.key,
          en: targetMeta.en,
          ur: targetMeta.ur,
          prayerTime12: targetTime12,
          audible: Boolean(alarmConfig.audiblePrayers[targetMeta.key] ?? true),
        },
        true,
        onVisualToast
      );
    },
    [
      nextScheduledSlot,
      nextPrayer,
      times,
      lang,
      triggerScheduledAlarm,
      alarmConfig.audiblePrayers,
    ]
  );

  const togglePrayerAlarmEnabled = useCallback(
    (key: string) => {
      void unlockPrayerAudio();
      updateAlarmConfig((prev) => ({
        ...prev,
        enabledPrayers: {
          ...prev.enabledPrayers,
          [key]: !prev.enabledPrayers[key],
        },
      }));
    },
    [updateAlarmConfig]
  );

  const togglePrayerAlarmAudible = useCallback(
    (key: string) => {
      void unlockPrayerAudio();
      updateAlarmConfig((prev) => ({
        ...prev,
        audiblePrayers: {
          ...prev.audiblePrayers,
          [key]: !prev.audiblePrayers[key],
        },
      }));
    },
    [updateAlarmConfig]
  );

  const setAlarmLeadMinutes = useCallback(
    (leadMinutes: 0 | 5 | 10 | 15) => {
      void unlockPrayerAudio();
      updateAlarmConfig((prev) => ({ ...prev, leadMinutes }));
    },
    [updateAlarmConfig]
  );

  const togglePrayerReminder = useCallback(
    (key: string) => {
      void unlockPrayerAudio();
      const willEnable = !alarmConfig.prayerReminders[key]?.enabled;
      if (willEnable && !notificationsEnabled) {
        setNotificationsEnabled(true);
        setStore('pnotif', '1');
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'default'
        ) {
          void requestBrowserNotificationPermission();
        }
      }
      updateAlarmConfig((prev) => {
        const current = prev.prayerReminders[key] || { enabled: false, leadMinutes: 10 as ReminderLeadMinutes };
        return {
          ...prev,
          prayerReminders: {
            ...prev.prayerReminders,
            [key]: {
              ...current,
              enabled: !current.enabled,
            },
          },
        };
      });
    },
    [alarmConfig.prayerReminders, notificationsEnabled, requestBrowserNotificationPermission, updateAlarmConfig]
  );

  const setPrayerReminderLead = useCallback(
    (key: string, leadMinutes: ReminderLeadMinutes) => {
      void unlockPrayerAudio();
      if (!notificationsEnabled) {
        setNotificationsEnabled(true);
        setStore('pnotif', '1');
      }
      updateAlarmConfig((prev) => ({
        ...prev,
        prayerReminders: {
          ...prev.prayerReminders,
          [key]: {
            enabled: true,
            leadMinutes,
          },
        },
      }));
    },
    [notificationsEnabled, updateAlarmConfig]
  );

  const setAlarmMasterSound = useCallback(
    (soundEnabled: boolean) => {
      void unlockPrayerAudio();
      if (!soundEnabled) stopPrayerAlarmSound();
      updateAlarmConfig((prev) => ({ ...prev, soundEnabled }));
    },
    [updateAlarmConfig]
  );

  const setAlarmTone = useCallback(
    (tone: AlarmToneId) => {
      void unlockPrayerAudio();
      updateAlarmConfig((prev) => ({ ...prev, tone }));
    },
    [updateAlarmConfig]
  );

  const setAlarmVolume = useCallback(
    (volume: number) => {
      updateAlarmConfig((prev) => ({
        ...prev,
        volume: Math.min(1, Math.max(0.2, volume)),
      }));
    },
    [updateAlarmConfig]
  );

  const previewAlarmSound = useCallback(() => {
    void unlockPrayerAudio().then(() =>
      playPrayerAlarmSound(alarmConfig.tone, alarmConfig.volume, 1)
    );
  }, [alarmConfig.tone, alarmConfig.volume]);

  const dismissActiveAlarm = useCallback(() => {
    stopPrayerAlarmSound();
    setActiveAlarm(null);
  }, []);

  const snoozeActiveAlarm = useCallback(
    (minutes = 5, onVisualToast?: (msg: string) => void) => {
      const current = activeAlarm;
      stopPrayerAlarmSound();
      setActiveAlarm(null);
      if (!current) return;

      if (snoozeTimerRef.current !== null) {
        window.clearTimeout(snoozeTimerRef.current);
      }
      snoozeTimerRef.current = window.setTimeout(() => {
        snoozeTimerRef.current = null;
        const meta = PRAYER_NAMES.find((p) => p.key === current.key) || {
          key: current.key,
          en: current.label,
          ur: current.label,
        };
        triggerScheduledAlarm({
          key: meta.key,
          en: meta.en,
          ur: meta.ur,
          prayerTime12: current.time12,
          audible: current.audible,
        });
      }, minutes * 60 * 1000);

      onVisualToast?.(
        lang === 'ur'
          ? `${current.label} کا الارم ${minutes} منٹ کے لیے مؤخر کر دیا گیا`
          : `${current.label} alarm snoozed for ${minutes} min`
      );
    },
    [activeAlarm, lang, triggerScheduledAlarm]
  );

  useEffect(() => {
    return () => {
      stopPrayerAlarmSound();
      if (snoozeTimerRef.current !== null) {
        window.clearTimeout(snoozeTimerRef.current);
      }
    };
  }, []);

  return {
    times,
    adjustedBaseTimes,
    userOffsets,
    nextPrayer,
    sehriIftar,
    clockStr: formatClock(nowInTz, lang),
    nowInTz,
    timezone,
    locationLabel,
    cityIndex,
    mode,
    coords,
    customCity,
    detectingLocation,
    locationError,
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
    setCity,
    setCustomLocation,
    clearLocationError: () => setLocationError(''),
    requestGps,
    setMethod,
    setAsrSchool,
    savePrayerOffset,
    resetPrayerOffset,
    toggleNotifications,
    requestBrowserNotificationPermission,
    simulateNotification,
    togglePrayerAlarmEnabled,
    togglePrayerAlarmAudible,
    setAlarmLeadMinutes,
    togglePrayerReminder,
    setPrayerReminderLead,
    setAlarmMasterSound,
    setAlarmTone,
    setAlarmVolume,
    previewAlarmSound,
    dismissActiveAlarm,
    snoozeActiveAlarm,
    fetchDay,
    reload: () => loadTimes(false),
  };
}
