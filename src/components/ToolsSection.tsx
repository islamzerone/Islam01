import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  History,
  Loader2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Lang, TabId } from '../types/islam01';
import {
  getHijriMonthName,
  getIslamicEvent,
  getUpcomingEvents,
  toHijri,
} from '../utils/hijri';
import { triggerHaptic } from '../utils/haptics';
import { getStore, setStore } from '../utils/storage';
import {
  buildLast30DaysChartData,
  clearTasbeehDailyHistory,
  DHIKR_PRESETS,
  loadTasbeehDailyHistory,
  recordTasbeehIncrement,
  toLocalDateKey,
  type TasbeehDailyMap,
  type TasbeehDayChartDatum,
} from '../utils/tasbeehHistory';
import { HijriConverter } from './HijriConverter';
import { IconGlyph } from './IconGlyph';
import { PWAInstallButton } from './PWAInstallBanner';
import { KAABA_COORDS, QiblaMapView } from './QiblaMapView';
import { ZakatCalculator } from './ZakatCalculator';

function computeQiblaBearing(latDeg: number, lngDeg: number): number {
  const rad = Math.PI / 180;
  const lat = latDeg * rad;
  const lng = lngDeg * rad;
  const kaabaLat = KAABA_COORDS.lat * rad;
  const kaabaLng = KAABA_COORDS.lng * rad;
  const y = Math.sin(kaabaLng - lng) * Math.cos(kaabaLat);
  const x =
    Math.cos(lat) * Math.sin(kaabaLat) -
    Math.sin(lat) * Math.cos(kaabaLat) * Math.cos(kaabaLng - lng);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

function computeDistanceKm(latDeg: number, lngDeg: number): number {
  const rad = Math.PI / 180;
  const R = 6371;
  const dLat = (KAABA_COORDS.lat - latDeg) * rad;
  const dLng = (KAABA_COORDS.lng - lngDeg) * rad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(latDeg * rad) *
      Math.cos(KAABA_COORDS.lat * rad) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface ToolsSectionProps {
  lang: Lang;
  view: 'more' | 'qibla' | 'tasbeeh' | 'zakat' | 'cal' | 'events';
  hijriAdj: number;
  hideQibla?: boolean;
  hideTools?: boolean;
  hideIbadaat?: boolean;
  hideDuas?: boolean;
  onChangeHijriAdj: (adj: number) => void;
  onNavigate: (tab: TabId) => void;
  onOpenGuide: (guideId: string) => void;
  onToast?: (msg: string) => void;
}

const MORE_ITEMS = [
  { id: 'g:qaida', icon: 'alif', ur: 'نورانی قاعدہ', en: 'Noorani Qaida' },
  { id: 't:qibla', icon: 'compass', ur: 'قبلہ', en: 'Qibla' },
  { id: 't:tasbeeh', icon: 'beads', ur: 'تسبیح', en: 'Tasbeeh' },
  { id: 't:zakat', icon: 'zakat', ur: 'زکوٰۃ کیلکولیٹر', en: 'Zakat Calculator' },
  { id: 't:cal', icon: 'calendar', ur: 'کیلنڈر', en: 'Calendar' },
  { id: 't:events', icon: 'star', ur: 'اسلامی ایام', en: 'Events' },
  { id: 'g:kalmay', icon: 'finger', ur: 'چھ کلمے', en: '6 Kalimas' },
  { id: 'g:dua', icon: 'hands', ur: 'روزمرہ دعائیں', en: 'Daily Duas' },
  { id: 'g:wudu', icon: 'drop', ur: 'وضو', en: 'Wudu' },
  { id: 't:mens', icon: 'shield', ur: "For Men's", en: "For Men's" },
  { id: 't:womans', icon: 'heart', ur: 'For Women', en: 'For Women' },
];

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_UR = ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'];

export const ToolsSection: React.FC<ToolsSectionProps> = ({
  lang,
  view,
  hijriAdj,
  hideQibla = false,
  hideTools = false,
  hideIbadaat = false,
  hideDuas = false,
  onChangeHijriAdj,
  onNavigate,
  onOpenGuide,
  onToast,
}) => {
  // Tasbeeh state (dedicated key avoids collision with translation-audio 'tc')
  const [tasbeehCount, setTasbeehCount] = useState<number>(() => {
    const dedicated = getStore('tasbeeh_count');
    if (dedicated !== null) return Math.max(0, parseInt(dedicated, 10) || 0);
    const legacy = getStore('tc');
    if (legacy && /^\d+$/.test(legacy)) return Math.max(0, parseInt(legacy, 10) || 0);
    return 0;
  });
  const [selectedDhikrId, setSelectedDhikrId] = useState<string>(
    () => getStore('tasbeeh_dhikr') || DHIKR_PRESETS[0].id
  );
  const [tasbeehHistory, setTasbeehHistory] = useState<TasbeehDailyMap>(() => {
    const dedicated = getStore('tasbeeh_count');
    const initial =
      dedicated !== null
        ? parseInt(dedicated, 10) || 0
        : getStore('tc') && /^\d+$/.test(getStore('tc') || '')
          ? parseInt(getStore('tc') || '0', 10) || 0
          : 0;
    return loadTasbeehDailyHistory(initial);
  });
  const [historyFilterAllDays, setHistoryFilterAllDays] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const last30DaysData = useMemo(
    () => buildLast30DaysChartData(tasbeehHistory, lang),
    [tasbeehHistory, lang]
  );

  // Qibla state
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const latRaw = getStore('plat');
    const lngRaw = getStore('plng');
    if (!latRaw || !lngRaw) return null;
    const lat = parseFloat(latRaw);
    const lng = parseFloat(lngRaw);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  });
  const [qiblaMode, setQiblaMode] = useState<'compass' | 'map'>('compass');
  const [detectingQibla, setDetectingQibla] = useState(false);
  const [qiblaBearing, setQiblaBearing] = useState<number | null>(() => {
    const latRaw = getStore('plat');
    const lngRaw = getStore('plng');
    if (!latRaw || !lngRaw) return null;
    const lat = parseFloat(latRaw);
    const lng = parseFloat(lngRaw);
    return Number.isFinite(lat) && Number.isFinite(lng) ? computeQiblaBearing(lat, lng) : null;
  });
  const [heading, setHeading] = useState<number | null>(null);
  const [qiblaStatus, setQiblaStatus] = useState('');
  const [sensorHint, setSensorHint] = useState('');
  const gotSensorRef = useRef(false);
  const absSensorRef = useRef(false);
  const wasAlignedRef = useRef(false);

  const distanceKm = useMemo(
    () => (userCoords ? computeDistanceKm(userCoords.lat, userCoords.lng) : null),
    [userCoords]
  );

  // Calendar state
  const [calMonth, setCalMonth] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [selectedDay, setSelectedDay] = useState<Date>(() => new Date());

  // Device orientation listeners for Qibla
  useEffect(() => {
    if (view !== 'qibla') return;

    const updateHeading = (h: number) => {
      setHeading((prev) => {
        if (prev === null) return h;
        const delta = ((h - prev + 540) % 360) - 180;
        return (prev + delta * 0.25 + 360) % 360;
      });
    };

    const onAbs = (e: Event) => {
      const ev = e as DeviceOrientationEvent;
      if (ev.alpha != null) {
        absSensorRef.current = true;
        gotSensorRef.current = true;
        updateHeading((360 - ev.alpha) % 360);
      }
    };

    const onOri = (e: Event) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (ev.webkitCompassHeading != null) {
        gotSensorRef.current = true;
        updateHeading(ev.webkitCompassHeading);
      } else if (!absSensorRef.current && ev.absolute && ev.alpha != null) {
        gotSensorRef.current = true;
        updateHeading((360 - ev.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientationabsolute', onAbs, true);
    window.addEventListener('deviceorientation', onOri, true);

    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbs, true);
      window.removeEventListener('deviceorientation', onOri, true);
    };
  }, [view]);

  const diffDeg =
    qiblaBearing !== null && heading !== null
      ? ((qiblaBearing - heading + 540) % 360) - 180
      : null;
  const isFacingQibla = diffDeg !== null && Math.abs(diffDeg) < 6;

  useEffect(() => {
    if (isFacingQibla && !wasAlignedRef.current) {
      triggerHaptic('milestone');
    }
    wasAlignedRef.current = isFacingQibla;
  }, [isFacingQibla]);

  const handleFindQibla = async () => {
    const DevOri = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    try {
      if (DevOri?.requestPermission) {
        await DevOri.requestPermission();
      }
    } catch {
      // ignore
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setQiblaStatus(
        lang === 'ur'
          ? 'آپ کا براؤزر لوکیشن کو سپورٹ نہیں کرتا۔'
          : 'Geolocation is not supported by your browser.'
      );
      return;
    }

    setDetectingQibla(true);
    setQiblaStatus(
      lang === 'ur' ? 'لوکیشن تلاش کی جا رہی ہے…' : 'Finding your location…'
    );
    setSensorHint('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setStore('plat', String(nextCoords.lat));
        setStore('plng', String(nextCoords.lng));
        setUserCoords(nextCoords);
        setQiblaBearing(computeQiblaBearing(nextCoords.lat, nextCoords.lng));
        setDetectingQibla(false);
        setQiblaStatus('');

        setTimeout(() => {
          if (!gotSensorRef.current) {
            setSensorHint(
              lang === 'ur'
                ? 'اس فون میں کمپاس سینسر نہیں ملا۔ اوپر دیا گیا درجہ یا نقشہ دیکھیں۔'
                : 'No compass sensor detected on this device. Use the degree above or Map View for visual confirmation.'
            );
          }
        }, 2500);
      },
      () => {
        setDetectingQibla(false);
        setQiblaStatus(
          lang === 'ur' ? 'لوکیشن کی اجازت دیں۔' : 'Please allow location access.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (view === 'more') {
    const visibleMoreItems = MORE_ITEMS.filter((item) => {
      if (item.id === 't:qibla' && hideQibla) return false;
      if (
        (item.id === 't:tasbeeh' ||
          item.id === 't:zakat' ||
          item.id === 't:cal' ||
          item.id === 't:events') &&
        hideTools
      ) {
        return false;
      }
      if ((item.id === 'g:wudu' || item.id === 't:mens' || item.id === 't:womans') && hideIbadaat) {
        return false;
      }
      if (item.id === 'g:dua' && hideDuas) return false;
      return true;
    });

    return (
      <div className="space-y-4">
        <PWAInstallButton lang={lang} variant="card" />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {visibleMoreItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                const [kind, val] = item.id.split(':');
                if (kind === 'g') onOpenGuide(val);
                else onNavigate(val as TabId);
              }}
              className="flex flex-col items-center justify-center gap-3 min-h-[140px] rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 text-center shadow-sm hover:border-[var(--pri)] active:scale-[0.98] transition-all"
            >
              <span className="w-12 h-12 rounded-2xl bg-[color-mix(in_srgb,var(--pri)_13%,transparent)] text-[var(--pri)] flex items-center justify-center">
                <IconGlyph name={item.icon} className="w-6 h-6" />
              </span>
              <span className="font-bold text-sm text-[var(--tx)]">
                {lang === 'ur' ? item.ur : item.en}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (view === 'qibla') {
    let qiblaLabel =
      qiblaStatus ||
      (lang === 'ur'
        ? 'قبلہ کی سمت دیکھنے کے لیے نیچے بٹن دبائیں'
        : 'Press the button below to find the Qibla direction');

    if (qiblaBearing !== null) {
      if (diffDeg === null) {
        qiblaLabel =
          lang === 'ur'
            ? `قبلہ: ${Math.round(qiblaBearing)}° (شمال سے)`
            : `Qibla: ${Math.round(qiblaBearing)}° from North`;
      } else if (isFacingQibla) {
        qiblaLabel =
          lang === 'ur' ? '✔ آپ قبلہ کی طرف ہیں' : '✔ You are facing the Qibla';
      } else {
        const turnDeg = Math.abs(Math.round(diffDeg));
        qiblaLabel =
          lang === 'ur'
            ? `قبلہ: ${Math.round(qiblaBearing)}° · ${turnDeg}° ${diffDeg > 0 ? 'دائیں' : 'بائیں'} گھومیں`
            : `Qibla: ${Math.round(qiblaBearing)}° · turn ${turnDeg}° ${diffDeg > 0 ? 'right' : 'left'}`;
      }
    }

    const needleRot = diffDeg !== null ? diffDeg : qiblaBearing || 0;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => onNavigate('more')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px] whitespace-nowrap shrink-0"
          >
            {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {lang === 'ur' ? 'واپس' : 'Back'}
          </button>

          {/* Compass / Map View Rounded Switcher */}
          <div className="pill-bar-track inline-flex items-center p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setQiblaMode('compass')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[36px] whitespace-nowrap transition-colors duration-200 ${
                qiblaMode === 'compass'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {lang === 'ur' ? 'کمپس' : 'Compass'}
            </button>
            <button
              type="button"
              onClick={() => {
                setQiblaMode('map');
                if (!userCoords && !detectingQibla) {
                  handleFindQibla();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[36px] whitespace-nowrap transition-colors duration-200 ${
                qiblaMode === 'map'
                  ? 'pill-bar-thumb'
                  : 'text-[var(--mut)] hover:text-[var(--tx)]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              {lang === 'ur' ? 'نقشہ' : 'Map View'}
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 text-center shadow-sm max-w-2xl mx-auto">
          {qiblaMode === 'compass' ? (
            <>
              <div
                className={`w-64 sm:w-72 mx-auto my-2 rounded-full transition-shadow duration-300 ${
                  isFacingQibla
                    ? 'ring-4 ring-[var(--pri)] shadow-[0_0_40px_color-mix(in_srgb,var(--pri)_55%,transparent)]'
                    : ''
                }`}
              >
                <svg viewBox="-112 -112 224 224" className="w-full block">
                  <g transform={`rotate(${heading !== null ? -heading : 0})`}>
                    <circle r="100" fill="none" stroke="var(--mut)" strokeWidth="2" opacity="0.4" />
                    {Array.from({ length: 72 }, (_, i) => {
                      const len = i % 9 === 0 ? 12 : 6;
                      return (
                        <line
                          key={i}
                          x1="0"
                          y1="-100"
                          x2="0"
                          y2={-100 + len}
                          transform={`rotate(${i * 5})`}
                          stroke="var(--mut)"
                          strokeWidth={i % 9 === 0 ? 2 : 1}
                          opacity="0.6"
                        />
                      );
                    })}
                    <text y="-70" textAnchor="middle" fill="#d92d20" fontWeight="700" fontSize="15">
                      {lang === 'ur' ? 'ش' : 'N'}
                    </text>
                    <text y="78" textAnchor="middle" fill="var(--tx)" fontWeight="700" fontSize="15">
                      {lang === 'ur' ? 'ج' : 'S'}
                    </text>
                    <text x="76" y="6" textAnchor="middle" fill="var(--tx)" fontWeight="700" fontSize="15">
                      {lang === 'ur' ? 'م' : 'E'}
                    </text>
                    <text x="-76" y="6" textAnchor="middle" fill="var(--tx)" fontWeight="700" fontSize="15">
                      {lang === 'ur' ? 'غ' : 'W'}
                    </text>

                    {qiblaBearing !== null && (
                      <g transform={`rotate(${qiblaBearing})`}>
                        <circle cy="-102" r="12" fill="var(--card)" stroke="var(--acc)" strokeWidth="1.5" />
                        <rect x="-6" y="-108" width="12" height="12" rx="2" fill="var(--acc)" />
                      </g>
                    )}
                  </g>

                  <g transform={`rotate(${needleRot})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-60"
                      stroke="var(--acc)"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <polygon points="0,-78 -9,-58 9,-58" fill="var(--acc)" />
                  </g>
                  <circle r="6" fill="var(--pri)" />
                  <polygon points="0,-112 -7,-100 7,-100" fill="var(--pri)" />
                </svg>
              </div>

              <p className="font-bold text-base text-[var(--tx)] mt-3 tabular-nums">{qiblaLabel}</p>
              {heading !== null && (
                <p className="text-xs text-[var(--mut)] mt-1 tabular-nums">
                  {lang === 'ur'
                    ? `آپ کا رخ: ${Math.round(heading)}°`
                    : `Your heading: ${Math.round(heading)}°`}
                </p>
              )}
              {distanceKm !== null && (
                <p className="text-xs text-[var(--mut)] mt-0.5 tabular-nums">
                  {lang === 'ur'
                    ? `خانہ کعبہ سے فاصلہ: ${Math.round(distanceKm).toLocaleString()} کلومیٹر`
                    : `Distance to Kaaba: ${Math.round(distanceKm).toLocaleString()} km`}
                </p>
              )}
              {sensorHint && <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">{sensorHint}</p>}
            </>
          ) : (
            <QiblaMapView
              lang={lang}
              userCoords={userCoords}
              qiblaBearing={qiblaBearing}
              distanceKm={distanceKm}
              detecting={detectingQibla}
              onDetectLocation={handleFindQibla}
            />
          )}

          {qiblaStatus && qiblaMode === 'map' && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">{qiblaStatus}</p>
          )}

          <button
            onClick={handleFindQibla}
            disabled={detectingQibla}
            className="mt-5 w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--pri)] text-[var(--on)] py-3.5 px-4 text-sm font-bold min-h-[48px] disabled:opacity-65 transition-opacity"
          >
            {detectingQibla ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <MapPin className="w-4 h-4" />
            )}
            {detectingQibla
              ? lang === 'ur'
                ? 'لوکیشن تلاش کی جا رہی ہے…'
                : 'Detecting Location…'
              : userCoords
                ? lang === 'ur'
                  ? 'لوکیشن تازہ کریں'
                  : 'Refresh Location & Qibla'
                : lang === 'ur'
                  ? 'قبلہ معلوم کریں'
                  : 'Find Qibla'}
          </button>

          <p className="text-xs text-[var(--mut)] leading-relaxed mt-4">
            {qiblaMode === 'map'
              ? lang === 'ur'
                ? 'نقشے پر سنہری خط آپ کے موجودہ مقام سے خانہ کعبہ کی سمت دکھاتا ہے۔ عمارت یا گلی کی سمت کی تصدیق کے لیے "میرا مقام" پر زوم کریں۔'
                : 'The golden geodesic line shows the shortest great-circle path from your location to the Holy Kaaba. Tap "My Location" to align visually with nearby streets and buildings.'
              : lang === 'ur'
                ? 'فون کو سیدھا (زمین کے برابر) پکڑیں اور آہستہ آہستہ گھمائیں۔ جب کعبہ کا نشان اوپر والے نشان پر آ جائے اور کنارہ چمکے تو آپ قبلہ کی طرف ہیں۔'
                : 'Hold the phone flat and turn slowly. When the Kaaba marker aligns at the top and the ring glows, you are facing the Qibla.'}
          </p>
        </div>
      </div>
    );
  }

  if (view === 'tasbeeh') {
    const activePreset =
      DHIKR_PRESETS.find((d) => d.id === selectedDhikrId) || DHIKR_PRESETS[0];
    const todayKey = toLocalDateKey();
    const todayTotal = tasbeehHistory[todayKey]?.total || 0;
    const total30Days = last30DaysData.reduce((acc, d) => acc + d.count, 0);
    const activeDays30 = last30DaysData.filter((d) => d.count > 0).length;
    const avgPerActiveDay =
      activeDays30 > 0 ? Math.round(total30Days / activeDays30) : 0;

    const historyRows = [...last30DaysData]
      .reverse()
      .filter((row) => historyFilterAllDays || row.count > 0 || row.isToday);

    const increment = () => {
      const next = tasbeehCount + 1;
      setTasbeehCount(next);
      setStore('tasbeeh_count', String(next));
      setTasbeehHistory((prev) => recordTasbeehIncrement(prev, activePreset.id, 1));
      setConfirmClearHistory(false);
      triggerHaptic(next > 0 && (next % 33 === 0 || next % 100 === 0) ? 'milestone' : 'count');
    };

    const reset = () => {
      setTasbeehCount(0);
      setStore('tasbeeh_count', '0');
      triggerHaptic('reset');
    };

    const selectPreset = (presetId: string) => {
      setSelectedDhikrId(presetId);
      setStore('tasbeeh_dhikr', presetId);
      triggerHaptic('tap');
    };

    const handleClearHistory = () => {
      if (!confirmClearHistory) {
        setConfirmClearHistory(true);
        return;
      }
      setTasbeehHistory(clearTasbeehDailyHistory());
      setConfirmClearHistory(false);
      triggerHaptic('reset');
    };

    const cyclePct = Math.min(
      100,
      Math.round(((tasbeehCount % activePreset.target) || (tasbeehCount > 0 ? activePreset.target : 0)) / activePreset.target * 100)
    );

    return (
      <div className="space-y-4">
        <button
          onClick={() => {
            triggerHaptic('tap');
            onNavigate('more');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
        >
          {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {lang === 'ur' ? 'واپس' : 'Back'}
        </button>

        {/* Tasbeeh Counter Card */}
        <div className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-7 text-center shadow-sm max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-sm font-bold text-[var(--tx)]">
              {lang === 'ur' ? 'تسبیح کاؤنٹر' : 'Tasbeeh Counter'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] text-xs font-bold tabular-nums">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>
                {lang === 'ur'
                  ? `آج کا ذکر: ${todayTotal.toLocaleString('en')}`
                  : `Today: ${todayTotal.toLocaleString('en')}`}
              </span>
            </span>
          </div>

          {/* Dhikr Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 justify-start sm:justify-center">
            {DHIKR_PRESETS.map((preset) => {
              const isSelected = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors min-h-[36px] ${
                    isSelected
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : 'border-[var(--bd)] bg-[var(--bg)] text-[var(--mut)] hover:text-[var(--tx)]'
                  }`}
                >
                  {lang === 'ur' ? preset.ur : preset.en}
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="font-arabic text-2xl sm:text-3xl text-[var(--tx)] leading-relaxed">
              {activePreset.ar}
            </div>
            <div className="text-xs text-[var(--mut)] tabular-nums">
              {lang === 'ur'
                ? `ہدف: ${activePreset.target}`
                : `Target: ${activePreset.target}`}
            </div>
          </div>

          <div className="font-display text-7xl font-bold text-[var(--pri)] tabular-nums">
            {tasbeehCount}
          </div>

          {/* Target progress bar */}
          <div className="max-w-xs mx-auto h-1.5 rounded-full bg-[var(--bg)] border border-[var(--bd)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${tasbeehCount === 0 ? 0 : cyclePct}%`,
                background: 'linear-gradient(90deg, var(--pri), var(--acc))',
              }}
            />
          </div>

          <div className="max-w-sm mx-auto space-y-2.5">
            <button
              onClick={increment}
              className="w-full py-6 rounded-2xl bg-[var(--pri)] text-[var(--on)] text-xl font-bold active:scale-[0.97] transition-transform shadow-md min-h-[76px]"
            >
              {lang === 'ur' ? 'گنیں' : 'Count'}
            </button>
            <button
              onClick={reset}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl border border-[var(--bd)] text-sm font-semibold text-[var(--tx)] min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              {lang === 'ur' ? 'موجودہ گنتی ری سیٹ کریں' : 'Reset Current Counter'}
            </button>
          </div>
        </div>

        {/* Last 30 Days Dhikr Progress Bar Chart (Recharts) */}
        <section
          aria-label={lang === 'ur' ? 'گزشتہ 30 دنوں کی تسبیح کارکردگی' : 'Last 30 days dhikr progress'}
          className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm max-w-2xl mx-auto space-y-4"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[var(--tx)]">
                  {lang === 'ur' ? 'گزشتہ 30 دنوں کا ذکر چارٹ' : 'Last 30 Days Dhikr Progress'}
                </h3>
                <p className="text-xs text-[var(--mut)]">
                  {lang === 'ur'
                    ? 'روزانہ تسبیح کی تعداد کا بصری ریکارڈ'
                    : 'Daily dhikr count tracked over the past 30 days'}
                </p>
              </div>
            </div>
          </div>

          {/* 3-Metric Summary */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'آج' : 'Today'}
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[var(--acc)] tabular-nums mt-0.5">
                {todayTotal.toLocaleString('en')}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--mut)]">
                {lang === 'ur' ? '30 دن کل' : '30-Day Total'}
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[var(--pri)] tabular-nums mt-0.5">
                {total30Days.toLocaleString('en')}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--bg)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--mut)]">
                {lang === 'ur' ? 'روزانہ اوسط' : 'Active Avg'}
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[var(--tx)] tabular-nums mt-0.5">
                {avgPerActiveDay.toLocaleString('en')}
              </div>
            </div>
          </div>

          {/* Recharts BarChart (always LTR for proper SVG axis layout) */}
          <div dir="ltr" className="w-full h-56 pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={last30DaysData}
                margin={{ top: 8, right: 6, left: -14, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--bd)" />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: 'var(--mut)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={4}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--mut)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'color-mix(in srgb, var(--pri) 8%, transparent)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const datum = payload[0].payload as TasbeehDayChartDatum;
                    return (
                      <div className="rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 py-2 shadow-lg text-xs space-y-0.5">
                        <div className="font-bold text-[var(--tx)]">
                          {datum.fullLabel} ({datum.dateKey})
                        </div>
                        <div className="font-extrabold text-[var(--pri)] tabular-nums">
                          {datum.count.toLocaleString('en')}{' '}
                          {lang === 'ur' ? 'تسبیحات' : 'dhikr'}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={14}>
                  {last30DaysData.map((entry) => (
                    <Cell
                      key={entry.dateKey}
                      fill={
                        entry.isToday
                          ? 'var(--acc)'
                          : entry.count > 0
                            ? 'var(--pri)'
                            : 'var(--bd)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Daily Tasbeeh History Log */}
        <section
          aria-label={lang === 'ur' ? 'تسبیح ہسٹری لاگ' : 'Tasbeeh daily history log'}
          className="rounded-3xl border border-[var(--bd)] bg-[var(--card)] p-5 shadow-sm max-w-2xl mx-auto space-y-3"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)] flex items-center justify-center shrink-0">
                <History className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-bold text-[var(--tx)]">
                {lang === 'ur' ? 'روزانہ ذکر ہسٹری لاگ' : 'Daily History Log'}
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setHistoryFilterAllDays((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl border border-[var(--bd)] bg-[var(--bg)] text-xs font-semibold text-[var(--tx)] hover:border-[var(--pri)] min-h-[34px]"
              >
                {historyFilterAllDays
                  ? lang === 'ur'
                    ? 'صرف فعال دن'
                    : 'Active Days Only'
                  : lang === 'ur'
                    ? 'تمام 30 دن دکھائیں'
                    : 'Show All 30 Days'}
              </button>

              {total30Days > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  onBlur={() => setConfirmClearHistory(false)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold min-h-[34px] transition-colors ${
                    confirmClearHistory
                      ? 'border-rose-500 bg-rose-500 text-white'
                      : 'border-[var(--bd)] bg-[var(--bg)] text-rose-500 hover:border-rose-400'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {confirmClearHistory
                      ? lang === 'ur'
                        ? 'تصدیق کریں'
                        : 'Confirm Clear'
                      : lang === 'ur'
                        ? 'لاگ صاف کریں'
                        : 'Clear Log'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-[var(--bd)] max-h-72 overflow-y-auto pe-1">
            {historyRows.map((row) => {
              const breakdown = Object.entries(row.byDhikr)
                .filter(([, n]) => n > 0)
                .map(([id, n]) => {
                  const preset = DHIKR_PRESETS.find((p) => p.id === id);
                  const label = preset ? (lang === 'ur' ? preset.ur : preset.en) : id;
                  return `${label}: ${n.toLocaleString('en')}`;
                });
              return (
                <div
                  key={row.dateKey}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--tx)]">
                      <span>{row.fullLabel}</span>
                      <span className="text-[11px] font-medium text-[var(--mut)] tabular-nums" dir="ltr">
                        {row.dateKey}
                      </span>
                    </div>
                    {breakdown.length > 0 ? (
                      <div className="text-xs text-[var(--mut)] truncate mt-0.5">
                        {breakdown.join(' · ')}
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--mut)] mt-0.5">
                        {lang === 'ur' ? 'کوئی ذکر ریکارڈ نہیں' : 'No dhikr recorded'}
                      </div>
                    )}
                  </div>

                  <span
                    className={`shrink-0 px-3 py-1 rounded-xl text-xs font-extrabold tabular-nums ${
                      row.isToday
                        ? 'bg-[color-mix(in_srgb,var(--acc)_16%,transparent)] text-[var(--acc)]'
                        : row.count > 0
                          ? 'bg-[color-mix(in_srgb,var(--pri)_12%,transparent)] text-[var(--pri)]'
                          : 'bg-[var(--bg)] text-[var(--mut)]'
                    }`}
                  >
                    {row.count.toLocaleString('en')}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  if (view === 'zakat') {
    return (
      <div className="space-y-4">
        <button
          onClick={() => {
            triggerHaptic('tap');
            onNavigate('more');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-sm font-semibold min-h-[44px]"
        >
          {lang === 'ur' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {lang === 'ur' ? 'واپس' : 'Back'}
        </button>

        <ZakatCalculator lang={lang} onToast={onToast} />
      </div>
    );
  }

  if (view === 'cal') {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';

    const firstHijri = toHijri(new Date(year, month, 1), hijriAdj);
    const lastHijri = toHijri(new Date(year, month, daysInMonth), hijriAdj);
    const selHijri = toHijri(selectedDay, hijriAdj);
    const selEvent = getIslamicEvent(selHijri, lang);
    const weekdays = lang === 'ur' ? WEEKDAYS_UR : WEEKDAYS_EN;

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4" dir="ltr">
            <button
              onClick={() => setCalMonth(new Date(year, month - 1, 1))}
              className="w-11 h-11 rounded-xl border border-[var(--bd)] flex items-center justify-center text-lg font-bold"
              aria-label="Previous month"
            >
              ‹
            </button>
            <b className="text-sm sm:text-base font-bold text-[var(--tx)] text-center">
              {calMonth.toLocaleDateString(locale, { month: 'long', year: 'numeric' })} ·{' '}
              {getHijriMonthName(firstHijri.m, lang)}
              {firstHijri.m !== lastHijri.m
                ? ` / ${getHijriMonthName(lastHijri.m, lang)}`
                : ''}{' '}
              {lastHijri.y}
            </b>
            <button
              onClick={() => setCalMonth(new Date(year, month + 1, 1))}
              className="w-11 h-11 rounded-xl border border-[var(--bd)] flex items-center justify-center text-lg font-bold"
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {weekdays.map((w) => (
              <div key={w} className="text-xs font-medium text-[var(--mut)] pb-2">
                {w}
              </div>
            ))}
            {Array.from({ length: firstDay }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
              const d = new Date(year, month, dayNum);
              const h = toHijri(d, hijriAdj);
              const isToday = d.toDateString() === today.toDateString();
              const isSelected = d.toDateString() === selectedDay.toDateString();
              const hasEvent = !!getIslamicEvent(h, lang);

              return (
                <button
                  key={dayNum}
                  onClick={() => setSelectedDay(d)}
                  className={`relative py-2 rounded-xl border transition-colors min-h-[48px] flex flex-col items-center justify-center ${
                    isSelected
                      ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                      : isToday
                        ? 'border-[var(--acc)] text-[var(--tx)]'
                        : 'border-transparent text-[var(--tx)] hover:bg-[var(--bg)]'
                  }`}
                >
                  <span className="text-sm font-bold tabular-nums leading-tight">{dayNum}</span>
                  <span
                    className={`text-[11px] tabular-nums leading-tight ${
                      isSelected ? 'text-[var(--on)] opacity-90' : 'text-[var(--mut)]'
                    }`}
                  >
                    {h.d}
                  </span>
                  {hasEvent && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[var(--acc)] mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 shadow-sm">
          <div className="font-bold text-sm text-[var(--tx)]">
            {selectedDay.toLocaleDateString(locale, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}{' '}
            = {selHijri.d} {getHijriMonthName(selHijri.m, lang)} {selHijri.y}{' '}
            {lang === 'ur' ? 'ہجری' : 'AH'}
          </div>
          <div className="text-sm text-[var(--mut)] mt-1">
            {selEvent || (lang === 'ur' ? 'کوئی خاص موقع نہیں۔' : 'No special event.')}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 shadow-sm">
          <div className="text-sm font-medium text-[var(--mut)] mb-3">
            {lang === 'ur'
              ? 'چاند کے مطابق ہجری تاریخ ایڈجسٹ کریں'
              : 'Adjust the Hijri date to moon sighting'}
          </div>
          <div className="flex gap-2">
            {[
              [-1, lang === 'ur' ? '−1 دن' : '−1 day'],
              [0, lang === 'ur' ? 'اصل' : 'Original'],
              [1, lang === 'ur' ? '+1 دن' : '+1 day'],
            ].map(([val, label]) => (
              <button
                key={String(val)}
                onClick={() => onChangeHijriAdj(Number(val))}
                className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold min-h-[44px] ${
                  hijriAdj === val
                    ? 'bg-[var(--pri)] text-[var(--on)] border-[var(--pri)]'
                    : 'border-[var(--bd)] text-[var(--tx)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <HijriConverter
          lang={lang}
          hijriAdj={hijriAdj}
          onChangeHijriAdj={onChangeHijriAdj}
        />
      </div>
    );
  }

  // Upcoming Events view
  const upcoming = getUpcomingEvents(hijriAdj, lang);
  const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--bd)] bg-[var(--card)] divide-y divide-[var(--bd)] px-4 shadow-sm">
        {upcoming.map((ev, idx) => (
          <div key={idx} className="py-4">
            <div className="font-bold text-base text-[var(--tx)]">{ev.title}</div>
            <div className="text-sm text-[var(--mut)] mt-0.5">
              {ev.date.toLocaleDateString(locale, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}{' '}
              · {ev.hijri.d} {getHijriMonthName(ev.hijri.m, lang)} {ev.hijri.y}{' '}
              {lang === 'ur' ? 'ہجری' : 'AH'}
            </div>
            <div className="text-xs font-semibold text-[var(--acc)] mt-1 tabular-nums">
              {ev.daysLeft === 0
                ? lang === 'ur'
                  ? 'آج'
                  : 'Today'
                : lang === 'ur'
                  ? `${ev.daysLeft} دن باقی`
                  : `${ev.daysLeft} days left`}
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-[var(--mut)] px-1">
        {lang === 'ur'
          ? 'تاریخیں ہجری کیلنڈر کے مطابق ہیں؛ چاند دیکھنے پر ایک دن کا فرق ہو سکتا ہے (کیلنڈر ٹیب میں ایڈجسٹ کریں)۔'
          : 'Dates follow the Hijri calendar; moon sighting may cause a one-day difference (adjust it in the Calendar tab).'}
      </p>
    </div>
  );
};
