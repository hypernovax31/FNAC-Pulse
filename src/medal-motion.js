export function createMedalMotion(
  onFrame,
  {
    reduced = false,
    request = globalThis.requestAnimationFrame?.bind(globalThis),
    cancel = globalThis.cancelAnimationFrame?.bind(globalThis),
    now = () => performance.now(),
  } = {},
) {
  let frame = null,
    disposed = false,
    angle = 0,
    tilt = 0,
    velocity = 0,
    last = 0,
    previousX = 0,
    previousY = 0,
    dragging = false,
    intro = null;
  const emit = () => {
    if (!disposed) onFrame({ angle, tilt, moving: dragging });
  };
  const stop = () => {
    if (frame !== null) cancel?.(frame);
    frame = null;
    intro = null;
  };
  const tick = (time) => {
    frame = null;
    if (disposed || dragging) return;
    const dt = Math.min(32, Math.max(1, time - last || 16));
    last = time;
    if (intro) {
      const t = Math.min(1, (time - intro.at) / (intro.duration || 1950)),
        ease = 1 - Math.pow(1 - t, 4);
      angle = intro.start + (intro.end - intro.start) * ease;
      tilt = -10 * Math.sin(Math.PI * t);
      if (t === 1) intro = null;
    } else {
      angle += velocity * dt;
      velocity *= Math.exp(-dt / 230);
      tilt *= Math.exp(-dt / 130);
    }
    emit();
    if (intro || Math.abs(velocity) > 0.002 || Math.abs(tilt) > 0.03)
      frame = request?.(tick) ?? null;
  };
  return {
    intro() {
      if (reduced || !request) return;
      stop();
      angle = -28;
      intro = { start: -28, end: 360, at: now() };
      last = now();
      emit();
      frame = request(tick);
    },
    start(x, y = 0) {
      stop();
      dragging = true;
      velocity = 0;
      previousX = x;
      previousY = y;
      last = now();
      emit();
    },
    move(x, y = 0) {
      if (!dragging) return;
      const time = now(),
        dx = (x - previousX) * 1.05;
      velocity = velocity * 0.3 + (dx / Math.max(8, time - last)) * 0.7;
      angle += dx;
      tilt = Math.max(-16, Math.min(16, tilt - (y - previousY) * 0.13));
      previousX = x;
      previousY = y;
      last = time;
      emit();
    },
    end(cancelled = false) {
      if (!dragging) return;
      dragging = false;
      velocity =
        cancelled || reduced || now() - last > 90 ? 0 : Math.max(-0.8, Math.min(0.8, velocity));
      if (reduced) {
        tilt = 0;
        emit();
        return;
      }
      last = now();
      emit();
      if (request) frame = request(tick);
    },
    turn(delta) {
      stop();
      dragging = false;
      velocity = 0;
      if (reduced || !request) {
        angle += delta;
        tilt = 0;
        emit();
        return;
      }
      intro = { start: angle, end: angle + delta, at: now(), duration: 650 };
      last = now();
      frame = request(tick);
    },
    dispose() {
      disposed = true;
      stop();
    },
  };
}
