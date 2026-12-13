export type AlarmToneId = 'adhan_chime' | 'gentle_bell' | 'classic_alarm';

export interface AlarmToneOption {
  id: AlarmToneId;
  ur: string;
  en: string;
}

export const ALARM_TONES: AlarmToneOption[] = [
  { id: 'adhan_chime', ur: 'حجاز نغمہ (پرسکون)', en: 'Hijaz Chime' },
  { id: 'gentle_bell', ur: 'نرم گھنٹی', en: 'Gentle Bell' },
  { id: 'classic_alarm', ur: 'واضح الارم', en: 'Classic Alarm' },
];

let sharedCtx: AudioContext | null = null;
let activeTimerIds: number[] = [];
let activeGainNodes: GainNode[] = [];

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

export async function unlockPrayerAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function stopPrayerAlarmSound(): void {
  for (const id of activeTimerIds) {
    window.clearTimeout(id);
  }
  activeTimerIds = [];

  for (const g of activeGainNodes) {
    try {
      g.gain.cancelScheduledValues(0);
      g.gain.value = 0;
      g.disconnect();
    } catch {
      // ignore already disconnected nodes
    }
  }
  activeGainNodes = [];
}

function scheduleNote(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType
) {
  const t0 = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + durationSec + 0.04);

  activeGainNodes.push(gain);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      // ignore
    }
  };
}

function playSequenceOnce(ctx: AudioContext, tone: AlarmToneId, volume: number): number {
  const v = Math.min(1, Math.max(0.08, volume)) * 0.35;

  if (tone === 'adhan_chime') {
    // Calm Hijaz-inspired modal cadence (D4 - Eb4 - F#4 - G4 - F#4 - Eb4 - D4)
    const notes: [number, number, number][] = [
      [293.66, 0.0, 0.55],
      [311.13, 0.38, 0.45],
      [369.99, 0.76, 0.55],
      [392.0, 1.18, 0.75],
      [369.99, 1.8, 0.45],
      [311.13, 2.2, 0.45],
      [293.66, 2.6, 0.95],
    ];
    for (const [freq, start, dur] of notes) {
      scheduleNote(ctx, freq, start, dur, v, 'sine');
      scheduleNote(ctx, freq * 2, start, dur * 0.7, v * 0.22, 'triangle');
    }
    return 3700;
  }

  if (tone === 'gentle_bell') {
    const hits = [0, 0.9, 1.8];
    for (const offset of hits) {
      scheduleNote(ctx, 523.25, offset, 0.85, v, 'sine');
      scheduleNote(ctx, 783.99, offset + 0.02, 0.6, v * 0.35, 'sine');
    }
    return 2900;
  }

  // classic_alarm
  const pulses = [0, 0.28, 0.56, 1.1, 1.38, 1.66];
  for (const offset of pulses) {
    scheduleNote(ctx, 880, offset, 0.18, v * 0.9, 'triangle');
  }
  return 2200;
}

export async function playPrayerAlarmSound(
  tone: AlarmToneId,
  volume: number,
  cycles = 2,
  onComplete?: () => void
): Promise<boolean> {
  stopPrayerAlarmSound();
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    return false;
  }

  if (ctx.state !== 'running') {
    return false;
  }

  const totalCycles = Math.max(1, Math.min(6, cycles));
  let elapsedMs = 0;

  for (let i = 0; i < totalCycles; i++) {
    const delay = elapsedMs;
    const cycleDurationMs = playSequenceOnceEstimate(tone);
    const tid = window.setTimeout(() => {
      if (ctx.state === 'running') {
        playSequenceOnce(ctx, tone, volume);
      }
    }, delay);
    activeTimerIds.push(tid);
    elapsedMs += cycleDurationMs + 450;
  }

  const endTimer = window.setTimeout(() => {
    stopPrayerAlarmSound();
    onComplete?.();
  }, elapsedMs + 100);
  activeTimerIds.push(endTimer);

  return true;
}

function playSequenceOnceEstimate(tone: AlarmToneId): number {
  if (tone === 'adhan_chime') return 3600;
  if (tone === 'gentle_bell') return 2800;
  return 2100;
}
