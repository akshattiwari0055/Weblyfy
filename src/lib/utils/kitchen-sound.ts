let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockKitchenAudio(): boolean {
  const ctx = getAudioContext();
  return Boolean(ctx);
}

function triggerRingTones(
  ctx: AudioContext,
  kind: "new_order" | "urgent" | "ready",
  volumePercent: number
): void {
  const gainLevel = Math.max(0.05, Math.min(1, volumePercent / 100)) * 0.85;
  const now = ctx.currentTime;

  const notes =
    kind === "new_order"
      ? [880, 1174.66, 880, 1174.66, 1318.51]
      : kind === "urgent"
        ? [783.99, 1046.5, 783.99, 1046.5]
        : [659.25, 987.77];

  const step = kind === "new_order" ? 0.16 : 0.14;
  const duration = kind === "new_order" ? 0.32 : 0.22;

  notes.forEach((freq, idx) => {
    const startAt = now + idx * step;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startAt);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, startAt);

    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainLevel, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startAt);
    overtone.start(startAt);
    osc.stop(startAt + duration + 0.02);
    overtone.stop(startAt + duration + 0.02);
  });
}

export function playKitchenChime(
  kind: "new_order" | "urgent" | "ready",
  volumePercent = 80
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "running") {
    triggerRingTones(ctx, kind, volumePercent);
    return;
  }

  void ctx
    .resume()
    .then(() => {
      if (ctx.state === "running") {
        triggerRingTones(ctx, kind, volumePercent);
      }
    })
    .catch(() => {});
}
