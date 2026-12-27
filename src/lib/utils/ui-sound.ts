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

/**
 * Unlocks the shared Web Audio context on user gesture so incoming
 * order whistle notifications play reliably without autoplay blocks.
 */
export function unlockAudioContext(): void {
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
  } catch {
    // Ignore audio errors
  }
}

/**
 * Plays a crisp, attention-grabbing two-chirp whistle sound for new customer orders.
 */
export function playWhistleOrderSound(): void {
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

    const triggerChirp = (startAt: number, f1: number, f2: number, f3: number, dur: number) => {
      if (!sharedCtx) return;
      const osc = sharedCtx.createOscillator();
      const gain = sharedCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(f1, startAt);
      osc.frequency.exponentialRampToValueAtTime(f2, startAt + dur * 0.55);
      osc.frequency.exponentialRampToValueAtTime(f3, startAt + dur);

      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.28, startAt + 0.025);
      gain.gain.setValueAtTime(0.24, startAt + dur * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0008, startAt + dur);

      osc.connect(gain);
      gain.connect(sharedCtx.destination);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.02);
    };

    // Two-chirp whistle: rising alert whistle
    triggerChirp(now, 1180, 1720, 1520, 0.16);
    triggerChirp(now + 0.19, 1380, 1980, 1820, 0.24);
  } catch {
    // Ignore audio errors on restricted devices
  }
}
