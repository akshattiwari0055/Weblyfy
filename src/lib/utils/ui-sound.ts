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
    // Play a 1-sample silent buffer to fully unlock mobile Safari/Chrome audio
    const buffer = sharedCtx.createBuffer(1, 1, 22050);
    const source = sharedCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(sharedCtx.destination);
    source.start(0);
  } catch {
    // Ignore audio errors
  }
}

let lastOrderRingAt = 0;

/**
 * Plays a clear, unmistakable restaurant order-received ring bell sound
 * using the Web Audio API. Awaits AudioContext.resume() before scheduling
 * oscillators so it never plays silently while suspended.
 */
export function playWhistleOrderSound(force = false): void {
  if (typeof window === "undefined") return;
  const nowMs = Date.now();
  if (!force && nowMs - lastOrderRingAt < 1500) return;
  lastOrderRingAt = nowMs;

  void (async () => {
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
        await sharedCtx.resume();
      }

      const now = sharedCtx.currentTime;

      const triggerRingPulse = (startAt: number, baseFreq: number, dur: number) => {
        if (!sharedCtx) return;
        const osc1 = sharedCtx.createOscillator();
        const osc2 = sharedCtx.createOscillator();
        const gain = sharedCtx.createGain();

        // Classic restaurant service-bell / ring harmonic pair
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(baseFreq, startAt);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(baseFreq * 1.5, startAt);

        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.45, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(sharedCtx.destination);

        osc1.start(startAt);
        osc2.start(startAt);
        osc1.stop(startAt + dur + 0.02);
        osc2.stop(startAt + dur + 0.02);
      };

      // Crisp 3-pulse restaurant order ring
      triggerRingPulse(now, 1046.5, 0.22);
      triggerRingPulse(now + 0.24, 1318.5, 0.22);
      triggerRingPulse(now + 0.48, 1567.98, 0.38);
    } catch {
      // Ignore audio errors on restricted devices
    }
  })();
}
