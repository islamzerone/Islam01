export type HapticPreset = 'tap' | 'toggle' | 'count' | 'milestone' | 'reset';

const HAPTIC_PATTERNS: Record<HapticPreset, number | number[]> = {
  tap: 8,
  toggle: 10,
  count: 12,
  milestone: [15, 35, 22],
  reset: [10, 25, 10],
};

/**
 * Checks whether the current environment is a mobile/touch device
 * that exposes the standard Vibration API.
 */
export function isMobileHapticsSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  if (typeof navigator.vibrate !== 'function') {
    return false;
  }

  const ua = navigator.userAgent || '';
  const navWithUAData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };
  const isMobileUA =
    Boolean(navWithUAData.userAgentData?.mobile) ||
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua);

  const isCoarseTouch =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
    (navigator.maxTouchPoints || 0) > 0 &&
    window.innerWidth <= 1024;

  return isMobileUA || isCoarseTouch;
}

/**
 * Triggers subtle haptic feedback when running on a mobile device
 * that supports navigator.vibrate. No-ops safely on desktop or unsupported browsers.
 */
export function triggerHaptic(preset: HapticPreset = 'tap'): boolean {
  if (!isMobileHapticsSupported()) {
    return false;
  }
  try {
    return navigator.vibrate(HAPTIC_PATTERNS[preset]);
  } catch {
    return false;
  }
}
