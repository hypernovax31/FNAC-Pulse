import React, { useCallback, useEffect, useRef, useState } from 'react';
import { animateGoalSpring, reducedCelebrationMotion } from './goal-celebration.js';
import { Trophy } from 'lucide-react';
import { Modal } from './Admin';
import { api } from './api';
import { saleMessage } from './sale-message.js';
import { achievementMessage, achievementSeenKey } from './goal-achievement.js';

function seen(event) {
  try {
    return localStorage.getItem(achievementSeenKey(event)) === '1';
  } catch {
    return false;
  }
}

export function useGoalAchievements({
  enabled,
  storeId,
  sellerId,
  departmentId,
  day,
  owner,
  salesSignal,
  goalsSignal,
  notificationsEnabled = false,
  canPresent = true,
}) {
  const [batch, setBatch] = useState({ scope: '', events: [] }),
    [pending, setPending] = useState({ scope: '', events: [] }),
    [current, setCurrent] = useState(null);
  const scope = enabled ? JSON.stringify([owner, departmentId, day]) : '',
    scopeRef = useRef(scope),
    sequence = useRef(0),
    inFlight = useRef(''),
    memory = useRef(new Set());
  scopeRef.current = scope;
  const refresh = useCallback(async () => {
    if (!scope || inFlight.current === scope || document.visibilityState === 'hidden') return;
    const id = ++sequence.current;
    inFlight.current = scope;
    try {
      const result = await api('/api/goal-achievements/check', { method: 'POST', body: {} });
      if (id !== sequence.current || scopeRef.current !== scope || result?.date !== day) return;
      const events = (Array.isArray(result.events) ? result.events : []).filter(
        (e) =>
          typeof e.id === 'string' &&
          e.storeId === storeId &&
          e.date === day &&
          e.departmentId === departmentId &&
          Number.isInteger(e.sellerId) &&
          Number.isInteger(e.serviceId),
      );
      setBatch({ scope, events });
      setPending((old) => ({
        scope,
        events: [
          ...new Map(
            [...(old.scope === scope ? old.events : []), ...events].map((e) => [
              achievementSeenKey(e),
              e,
            ]),
          ).values(),
        ],
      }));
    } catch {
      /* Les ventes restent utilisables ; la prochaine synchronisation réessaiera. */
    } finally {
      if (id === sequence.current) inFlight.current = '';
    }
  }, [scope, day, storeId, departmentId]);
  useEffect(() => {
    sequence.current++;
    inFlight.current = '';
    setCurrent(null);
    setBatch({ scope, events: [] });
    setPending({ scope, events: [] });
    if (!scope) return;
    void refresh();
    const sync = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const timer = setInterval(sync, 15000);
    document.addEventListener?.('visibilitychange', sync);
    window.addEventListener?.('online', sync);
    return () => {
      sequence.current++;
      inFlight.current = '';
      clearInterval(timer);
      document.removeEventListener?.('visibilitychange', sync);
      window.removeEventListener?.('online', sync);
    };
  }, [scope, refresh]);
  useEffect(() => {
    if (!scope) return;
    // La fenêtre Annuler précède la célébration ; aucun affichage optimiste.
    const timer = setTimeout(() => void refresh(), 6500);
    return () => clearTimeout(timer);
  }, [scope, salesSignal, goalsSignal, refresh]);
  useEffect(() => {
    if (
      !scope ||
      !notificationsEnabled ||
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    )
      return;
    let cancelled = false,
      stop;
    // FCM affiche déjà les notifications en arrière-plan. Au premier plan,
    // le même tag est utilisé, uniquement pour les réussites des collègues.
    Promise.resolve(navigator.serviceWorker?.ready)
      .then(async (registration) => {
        if (cancelled || typeof registration?.showNotification !== 'function') return;
        const messaging = await import('firebase/messaging');
        if (cancelled || typeof messaging.onMessage !== 'function') return;
        stop = messaging.onMessage(messaging.getMessaging(), (payload) => {
          const data = payload.data;
          if (
            cancelled ||
            !['goal-achievement', 'sale'].includes(data?.kind) ||
            data.storeId !== storeId ||
            data.departmentId !== departmentId ||
            data.date !== day ||
            Number(data.sellerId) === Number(sellerId)
          )
            return;
          void refresh();
          const goal = data.kind === 'goal-achievement';
          registration
            .showNotification(goal ? 'Objectif atteint !' : 'Ventes pour l’équipe !', {
              body: goal
                ? achievementMessage(data.serviceName, data.sellerName)
                : saleMessage(data.serviceName, data.sellerName, Number(data.count) || 1),
              tag: `${goal ? 'goal' : 'sale'}-${data.saleId}`,
              icon: new URL('icons/icon-192-v3.png', document.baseURI || window.location.href).href,
            })
            .catch(() => {});
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [scope, storeId, departmentId, day, sellerId, notificationsEnabled, refresh]);
  useEffect(() => {
    if (!scope || !canPresent || current || pending.scope !== scope) return;
    const event = pending.events.find(
      (e) => !memory.current.has(achievementSeenKey(e)) && !seen(e),
    );
    if (!event) return;
    const key = achievementSeenKey(event);
    memory.current.add(key);
    try {
      localStorage.setItem(key, '1');
    } catch {}
    setCurrent({ scope, event });
  }, [scope, current, pending, canPresent]);
  return {
    events: batch.scope === scope ? batch.events : [],
    event: canPresent && current?.scope === scope ? current.event : null,
    close: () => setCurrent(null),
  };
}

export function GoalAchievementDialog({ event, onClose }) {
  const close = useRef(onClose),
    celebration = useRef(null),
    canvas = useRef(null);
  close.current = onClose;
  useEffect(() => {
    if (reducedCelebrationMotion()) return;
    let cancelled = false,
      burst;
    const stopSpring = animateGoalSpring(celebration.current);
    if (canvas.current)
      import('canvas-confetti')
        .then((module) => {
          if (cancelled || !canvas.current || reducedCelebrationMotion()) return;
          const confetti = module.default || module;
          burst = confetti.create(canvas.current, {
            resize: true,
            useWorker: false,
            disableForReducedMotion: true,
          });
          void burst({
            particleCount: 95,
            spread: 90,
            startVelocity: 36,
            gravity: 1.05,
            ticks: 160,
            origin: { x: 0.5, y: 0.32 },
            colors: ['#f5c518', '#95d5a4', '#ffffff', '#60b8ca'],
            disableForReducedMotion: true,
          });
        })
        .catch(() => {});
    return () => {
      cancelled = true;
      stopSpring();
      burst?.reset();
    };
  }, [event.id]);
  useEffect(() => {
    const timer = setTimeout(() => close.current(), 5000);
    return () => clearTimeout(timer);
  }, [event.id]);
  return (
    <Modal title="Objectif atteint !" onClose={onClose}>
      <canvas ref={canvas} className="goal-confetti-canvas" aria-hidden="true" />
      <div ref={celebration} className="goal-achievement-celebration">
        <span className="goal-achievement-trophy" aria-hidden="true">
          <Trophy size={34} />
        </span>
        <p role="status">{achievementMessage(event.serviceName, event.sellerName)}</p>
        <span>Bravo pour cette belle réussite !</span>
      </div>
      <button type="button" className="primary-button full-button" onClick={onClose}>
        Continuer
      </button>
    </Modal>
  );
}
