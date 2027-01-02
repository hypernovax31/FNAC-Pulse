export function reducedCelebrationMotion() {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return true;
  }
}

// Réponse sous-amortie d’un ressort : masse 1, raideur 230, amortissement 17.
export function springFrames() {
  const stiffness = 230,
    damping = 17,
    decay = damping / 2,
    frequency = Math.sqrt(stiffness - decay * decay);
  const frames = Array.from({ length: 49 }, (_, index) => {
    const t = index / 60;
    const displacement =
      Math.exp(-decay * t) *
      (Math.cos(frequency * t) + (decay / frequency) * Math.sin(frequency * t));
    return {
      offset: index / 48,
      transform: `translateY(${(12 * displacement).toFixed(4)}px) scale(${(1 - 0.16 * displacement).toFixed(5)})`,
    };
  });
  frames[frames.length - 1] = { offset: 1, transform: 'translateY(0px) scale(1)' };
  return frames;
}

export function animateGoalSpring(element) {
  if (reducedCelebrationMotion() || typeof element?.animate !== 'function') return () => {};
  try {
    const animation = element.animate(springFrames(), {
      duration: 800,
      easing: 'linear',
      iterations: 1,
    });
    return () => animation.cancel();
  } catch {
    return () => {};
  }
}
