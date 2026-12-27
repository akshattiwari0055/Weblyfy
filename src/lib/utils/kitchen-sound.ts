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

export function playKitchenChime(
  kind: "new_order" | "urgent" | "ready",
  volumePercent = 80
): void {
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const gainLevel = Math.max(0.02, Math.min(1, volumePercent / 100)) * 0.28;
  const now = ctx.currentTime;

  const notes =
    kind === "new_order"
      ? [659.25, 880]
      : kind === "urgent"
        ? [523.25, 523.25, 783.99]
        : [587.33, 783.99];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === "urgent" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.14);

    gain.gain.setValueAtTime(0.001, now + idx * 0.14);
    gain.gain.exponentialRampToValueAtTime(
      gainLevel,
      now + idx * 0.14 + 0.02
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + idx * 0.14 + 0.18
    );

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.2);
  });
}
