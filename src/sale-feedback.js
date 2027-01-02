// Retour tactile et son synthétique très court ; aucun média téléchargé.
let context;
export function saleTapFeedback({ sound = true } = {}) {
  try {
    globalThis.navigator?.vibrate?.(8);
  } catch {}
  if (!sound) return;
  try {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!context || context.state === 'closed') context = new Audio();
    const ctx = context;
    const play = () => {
      const now = ctx.currentTime,
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + 0.06);
    };
    if (ctx.state === 'suspended')
      Promise.resolve(ctx.resume())
        .then(play)
        .catch(() => {});
    else play();
  } catch {}
}
