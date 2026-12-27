let sharedCtx: AudioContext | null = null;

/**
 * Plays a soft, subtle UI bubble-pop sound using the Web Audio API.
 * Safe to call inside user-gesture handlers; silently no-ops if unsupported.
 */
export function playBubbleClickSound(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedCtx || sharedCtx.state === "closed") {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume();
    }

    const now = sharedCtx.currentTime;
    const osc = sharedCtx.createOscillator();
    const gain = sharedCtx.createGain();

    // Soft bubble sweep: gentle upward-to-warm pitch curve
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.075);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);

    osc.connect(gain);
    gain.connect(sharedCtx.destination);

    osc.start(now);
    osc.stop(now + 0.085);
  } catch {
    // Ignore audio errors on restricted devices
  }
}
