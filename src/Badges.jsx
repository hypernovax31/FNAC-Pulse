import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  Award,
  Zap,
  Landmark,
  Cpu,
  PartyPopper,
  Utensils,
  Target,
  Trophy,
  Flame,
  Wrench,
  Turtle,
  Clapperboard,
  Share2,
  Lock,
} from 'lucide-react';
import { Modal } from './Admin';
import { api } from './api';
import {
  presenceConsent,
  savePresenceConsent,
  requestPresencePosition,
} from './presence-client.js';
import { presenceArtwork } from './geo-presence.js';
import {
  BADGES,
  CUMUL_BADGE_IDS,
  badgeRank,
  badgeForAward,
  medalCount,
  nextBadgeRank,
  LEGACY_BADGE_IDS,
} from './badges.js';
import { medalDate, EMBLEM_PATHS, presenceSymbol, presenceSymbolLabel } from './medal-art.js';
import { badgeShareFile, shareBadgeFile, badgeShareErrorMessage } from './badge-share.js';
import { createMedalRenderer } from './medal-renderer.js';
import { createMedalMotion } from './medal-motion.js';
import { animateGoalSpring, reducedCelebrationMotion } from './goal-celebration.js';
const ICONS = {
  bolt: Zap,
  pillar: Landmark,
  chip: Cpu,
  hat: PartyPopper,
  menu: Utensils,
  target: Target,
  double: Trophy,
  triple: Trophy,
  gauge: Flame,
  swiss: Wrench,
  turtle: Turtle,
  clap: Clapperboard,
};
export function MedalEmblem({ badge, size = 64 }) {
  const artwork = badge.artwork || presenceArtwork(badge, {});
  if (artwork)
    return (
      <span className={`medal-calendar-logo calendar-${artwork.kind}`}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {EMBLEM_PATHS[presenceSymbol(artwork)].map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
        <small>{presenceSymbolLabel(artwork)}</small>
      </span>
    );
  const Icon = ICONS[badge.icon];
  if (EMBLEM_PATHS[badge.icon] && !Icon)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {EMBLEM_PATHS[badge.icon].map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
    );
  return Icon ? (
    <Icon size={size} strokeWidth={1.5} aria-hidden="true" />
  ) : (
    <span className="medal-number" aria-hidden="true">
      {badge.icon}
    </span>
  );
}
export function Medal({ badge, award }) {
  const [pose, setPose] = useState({ angle: 0, tilt: 0, moving: false }),
    [webgl, setWebgl] = useState(false),
    canvas = useRef(null),
    renderer = useRef(null),
    motion = useRef(null),
    poseRef = useRef(pose),
    hint = useId();
  const { date, time } = medalDate(award),
    normalized = ((pose.angle % 360) + 360) % 360,
    back = normalized > 90 && normalized < 270;
  useEffect(() => {
    let lost = false;
    poseRef.current = { angle: 0, tilt: 0, moving: false };
    setPose(poseRef.current);
    const render = () => {
      renderer.current?.dispose();
      renderer.current = canvas.current ? createMedalRenderer(canvas.current, badge, award) : null;
      renderer.current?.draw(poseRef.current.angle, poseRef.current.tilt);
      setWebgl(!!renderer.current);
    };
    const onLost = (e) => {
      e.preventDefault();
      lost = true;
      setWebgl(false);
    };
    const onRestored = () => {
      lost = false;
      render();
    };
    render();
    motion.current = createMedalMotion(
      (next) => {
        poseRef.current = next;
        setPose(next);
        if (!lost) renderer.current?.draw(next.angle, next.tilt);
      },
      { reduced: reducedCelebrationMotion() },
    );
    if (canvas.current) motion.current.intro();
    const node = canvas.current;
    node?.addEventListener('webglcontextlost', onLost);
    node?.addEventListener('webglcontextrestored', onRestored);
    return () => {
      motion.current?.dispose();
      renderer.current?.dispose();
      renderer.current = null;
      node?.removeEventListener('webglcontextlost', onLost);
      node?.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [badge.id, award.obtainedAt, award.sellerName, award.storeName]);
  return (
    <div className="medal-viewer">
      <div
        className={`medal-stage${webgl ? ' has-metal-renderer' : ''}`}
        tabIndex={0}
        role="group"
        aria-label={`Médaillon ${badge.name}, ${back ? 'verso' : 'recto'}`}
        aria-describedby={hint}
        data-rotation={pose.angle.toFixed(2)}
        onKeyDown={(e) => {
          const delta =
            e.key === 'ArrowLeft'
              ? -30
              : e.key === 'ArrowRight'
                ? 30
                : e.key === 'Enter' || e.key === ' '
                  ? 180
                  : 0;
          if (delta) {
            e.preventDefault();
            motion.current?.turn(delta);
          }
        }}
        onPointerDown={(e) => {
          if (e.isPrimary === false || (e.button !== undefined && e.button !== 0)) return;
          motion.current?.start(e.clientX, e.clientY);
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.isPrimary !== false) motion.current?.move(e.clientX, e.clientY);
        }}
        onPointerUp={() => motion.current?.end()}
        onPointerCancel={() => motion.current?.end(true)}
        onLostPointerCapture={() => motion.current?.end(true)}
      >
        <canvas ref={canvas} className="medal-metal-canvas" aria-hidden="true" />
        <div
          aria-hidden="true"
          className={`medal-object metal-${badge.metal}${badge.metal === 'heirloom' ? ' is-jewelled' : ''}${pose.moving ? ' is-dragging' : ''}`}
          style={{
            transform: `rotateX(${pose.tilt}deg) rotateY(${pose.angle}deg)`,
            '--glint': `${50 + Math.sin((pose.angle * Math.PI) / 180) * 45}%`,
          }}
        >
          {Array.from({ length: 64 }, (_, i) => (
            <i key={i} className="medal-edge" style={{ '--edge': `${i * 5.625}deg` }} />
          ))}
          <div className="medal-face medal-front">
            <div className="medal-inner">
              <span className="medal-brand">FNAC PULSE</span>
              <div className="medal-logo">
                <MedalEmblem badge={badge} size={76} />
              </div>
              <strong className="medal-title">{badge.name}</strong>
              <span className="medal-indication">{badge.short}</span>
              {badge.edition && <span className="medal-edition">{badge.edition}</span>}
            </div>
          </div>
          <div className="medal-face medal-back">
            <div className="medal-inner medal-engraving">
              <span className="medal-brand">{badge.name}</span>
              <div className="medal-owner">
                <strong>{award.sellerName}</strong>
                <span className="medal-store">{award.storeName}</span>
              </div>
              <div className="medal-divider" />
              <time dateTime={award.obtainedAt}>
                {date}
                <br />
                {time}
              </time>
              {badge.edition && <span className="medal-edition">{badge.edition}</span>}
              <span className="medal-signature">
                {award.timeZone ? 'HEURE DU MAGASIN' : 'HEURE DE PARIS'}
              </span>
            </div>
          </div>
        </div>
        <span className="sr-only">
          {back
            ? `${award.sellerName}, ${award.storeName}, ${date} à ${time}, ${award.timeZone ? 'heure du magasin' : 'heure de Paris'}.`
            : badge.name}
        </span>
      </div>
      <p id={hint} className="medal-instructions">
        Glissez le médaillon pour le tourner à 360°.
      </p>
      <p className="medal-rule">{badge.rule}</p>
      {badge.podium && (
        <p className="medal-rule">
          {award.departmentName} · {award.score} vente{award.score > 1 ? 's' : ''}
          {award.tied ? ' · Place partagée ex æquo' : ''}. Remise à 19 h, heure du magasin (
          {award.timeZone}).
        </p>
      )}
    </div>
  );
}
function BadgeShareButton({ badge, award }) {
  const [ready, setReady] = useState(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setReady(null);
    setError('');
    setMessage('');
    if (typeof globalThis.document?.createElement !== 'function') return;
    badgeShareFile(badge, award)
      .then((file) => {
        if (!cancelled) setReady({ file, share: shareBadgeFile });
      })
      .catch((error) => {
        if (!cancelled) setError(badgeShareErrorMessage(error));
      });
    return () => {
      cancelled = true;
    };
  }, [badge.id, award.obtainedAt, award.sellerName, award.storeName, retry]);
  const share = async () => {
    if (error) {
      setRetry((n) => n + 1);
      return;
    }
    if (!ready || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await ready.share(ready.file, badge);
      if (result === 'downloaded')
        setMessage('Visuel enregistré : vous pouvez le partager depuis vos fichiers.');
    } catch {
      setMessage('Le partage n’a pas abouti. Réessayez.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className="primary-button full-button badge-share-button"
        onClick={share}
        disabled={busy || (!ready && !error)}
      >
        <Share2 size={18} />
        {error ? 'Réessayer le visuel' : busy ? 'Partage…' : 'Partager ma réussite'}
      </button>
      {error ? (
        <p className="badge-share-status" role="alert">
          {error}
        </p>
      ) : message ? (
        <p className="badge-share-status" role="status">
          {message}
        </p>
      ) : null}
    </>
  );
}
export function BadgeDialog({ award, onClose, celebrate = false, onPresented }) {
  const badge = badgeForAward(award),
    panel = useRef(null),
    canvas = useRef(null),
    presented = useRef(onPresented);
  presented.current = onPresented;
  useEffect(() => {
    presented.current?.(award);
  }, [award.id]);
  useEffect(() => {
    if (!celebrate || reducedCelebrationMotion()) return;
    const stop = animateGoalSpring(panel.current);
    let cancelled = false,
      burst;
    if (canvas.current)
      import('canvas-confetti')
        .then((m) => {
          if (cancelled || !canvas.current) return;
          burst = (m.default || m).create(canvas.current, {
            resize: true,
            useWorker: false,
            disableForReducedMotion: true,
          });
          void burst({
            particleCount: 80,
            spread: 85,
            origin: { y: 0.35 },
            disableForReducedMotion: true,
            colors: ['#f4d16a', '#dbe7ed', '#cd9763'],
          });
        })
        .catch(() => {});
    return () => {
      cancelled = true;
      stop();
      burst?.reset();
    };
  }, [award.id, celebrate]);
  if (!badge) return null;
  return (
    <Modal
      title={celebrate ? 'Nouveau badge débloqué !' : badge.name}
      subtitle={celebrate ? badge.name : 'Votre médaillon personnel'}
      onClose={onClose}
    >
      {celebrate && <canvas ref={canvas} className="goal-confetti-canvas" aria-hidden="true" />}
      <div ref={panel}>
        <Medal badge={badge} award={award} />
      </div>
      <BadgeShareButton badge={badge} award={award} />
    </Modal>
  );
}
export function BadgeCollection({ awards, total, loading, error, onRetry, onClose }) {
  const [selected, setSelected] = useState(null),
    earned = [...new Map(awards.map((a) => [a.id, a])).values()],
    count = medalCount(awards),
    nextRank = nextBadgeRank(count),
    collection = useRef(null),
    scrollPosition = useRef(0),
    lastTile = useRef(null);
  useLayoutEffect(() => {
    if (selected || !collection.current) return;
    const scroller = collection.current.closest('.modal-content');
    // Restaurer avant le premier affichage, sans que le focus clavier ne déplace la liste.
    if (scroller) scroller.scrollTop = scrollPosition.current;
    if (lastTile.current) {
      const focus = () =>
        collection.current
          ?.querySelector(`[data-badge-id="${lastTile.current}"]`)
          ?.focus({ preventScroll: true });
      // Le clic sur le fond de modale termine son action native après le rendu.
      if (globalThis.requestAnimationFrame) {
        const frame = requestAnimationFrame(focus);
        return () => cancelAnimationFrame(frame);
      }
      focus();
    }
  }, [selected]);
  const examine = (award, event) => {
    if (!award) return;
    scrollPosition.current = event?.currentTarget?.closest?.('.modal-content')?.scrollTop || 0;
    lastTile.current = award.id;
    setSelected(award);
  };
  if (selected) return <BadgeDialog award={selected} onClose={() => setSelected(null)} />;
  return (
    <Modal
      title="Mes badges"
      subtitle="Vos réalisations, gravées dans le métal."
      onClose={onClose}
      wide
    >
      <div ref={collection} className="badge-collection">
        <div className="badge-rank">
          <Award size={25} />
          <div>
            <strong>{badgeRank(count)}</strong>
            <span>
              {count} médaille{count !== 1 ? 's' : ''} gagnée{count !== 1 ? 's' : ''} · {total}{' '}
              vente{total > 1 ? 's' : ''} comptabilisée{total > 1 ? 's' : ''}
            </span>
            <small>
              Chaque médaille compte, éditions comprises.
              {nextRank ? ` ${nextRank[1]} à ${nextRank[0]} médailles.` : ''}
            </small>
          </div>
        </div>

        {loading && <p role="status">Actualisation de la collection…</p>}
        {error && (
          <p role="alert">
            {error}{' '}
            <button type="button" className="text-button" onClick={onRetry}>
              Réessayer
            </button>
          </p>
        )}
        {[
          {
            title: 'Les grandes collections de ventes',
            models: CUMUL_BADGE_IDS.map((id) => BADGES.find((b) => b.id === id)),
            cumul: true,
          },
          {
            title: 'Les défis de ventes',
            models: BADGES.filter((b) =>
              [
                'first',
                'speed',
                'hat',
                'menu',
                'swiss',
                'seven',
                'ten-week',
                'hour-sprinter',
                'hour-champion',
              ].includes(b.id),
            ),
          },
          {
            title: 'Les objectifs',
            models: BADGES.filter((b) =>
              [
                'overclock',
                'bullseye',
                'double',
                'triple',
                'smoke',
                'steady',
                'weekly-contract',
                'comeback',
              ].includes(b.id),
            ),
          },
          {
            title: 'La régularité des ventes',
            models: BADGES.filter((b) => ['pillar', 'three-days', 'weekly-ritual'].includes(b.id)),
          },
          {
            title: 'Les présences',
            models: BADGES.filter((b) =>
              [
                'weekly-piece',
                'attendance-fortnight',
                'attendance-month',
                'attendance-quarter',
                'attendance-year',
              ].includes(b.id),
            ),
          },
          {
            title: 'Le podium du samedi',
            description:
              'Les ventes confirmées, du lundi au samedi à 19 h, heure locale, sont présentées par département ; les places sont partagées en cas d’égalité.',
            models: BADGES.filter((b) => b.repeat === 'podium'),
          },
          {
            title: 'Médailles souvenirs',
            models: BADGES.filter(
              (b) => b.retired && earned.some((a) => (a.badgeId || a.id) === b.id),
            ),
          },
        ]
          .filter((group) => group.models.length)
          .map((group) => (
            <section className="badge-section" key={group.title} aria-label={group.title}>
              <h3>{group.title}</h3>
              {group.description && <p className="badge-reward-policy">{group.description}</p>}
              <div className={`badge-collection-grid${group.cumul ? ' badge-cumul-grid' : ''}`}>
                {group.models.flatMap((model) => {
                  const matches = earned
                    .filter((a) => (a.badgeId || a.id.split(':')[0]) === model.id)
                    .sort((a, b) =>
                      (b.periodStart || b.obtainedAt).localeCompare(a.periodStart || a.obtainedAt),
                    );
                  return (matches.length ? matches : [null]).map((award) => {
                    const b = award ? badgeForAward(award) : model;
                    return (
                      <button
                        type="button"
                        key={b.id}
                        className={`badge-tile${award ? ' is-earned' : ''}`}
                        disabled={!award}
                        data-badge-id={b.id}
                        onClick={(event) => examine(award, event)}
                        aria-label={`${b.name}${b.edition ? ` · ${b.edition}` : ''} — ${award ? 'obtenu, examiner le médaillon' : 'verrouillé'}`}
                      >
                        <span className={`badge-mini metal-${b.metal}`}>
                          <MedalEmblem badge={b} size={38} />
                          {!award && <Lock className="badge-lock" size={15} />}
                        </span>
                        <strong>{b.name}</strong>
                        {b.podium && (
                          <span className="badge-edition-label">{b.departmentName}</span>
                        )}
                        {b.edition && <span className="badge-edition-label">{b.edition}</span>}
                        <small>{b.rule}</small>
                        {!b.retired && b.repeat && (
                          <span className="badge-repeat-label">
                            Nouvelle édition{' '}
                            {b.repeat === 'day'
                              ? 'chaque jour'
                              : b.repeat === 'week'
                                ? 'chaque semaine'
                                : b.repeat === 'fortnight'
                                  ? 'chaque mois · 15 jours consécutifs'
                                  : b.repeat === 'month'
                                    ? 'chaque mois'
                                    : b.repeat === 'podium'
                                      ? 'chaque samedi à 19 h'
                                      : b.repeat === 'year'
                                        ? 'chaque année'
                                        : 'chaque trimestre'}
                          </span>
                        )}
                        <span className="badge-earned-label">
                          {award ? 'Détail du médaillon' : 'À débloquer'}
                        </span>
                      </button>
                    );
                  });
                })}
              </div>
            </section>
          ))}
      </div>
    </Modal>
  );
}
function seenKey(owner, id) {
  return `fnac-pulse-badge-seen:${LEGACY_BADGE_IDS.includes(id) ? '' : 'v2:'}${owner}:${id}`;
}
function wasSeen(owner, id) {
  try {
    return localStorage.getItem(seenKey(owner, id)) === '1';
  } catch {
    return false;
  }
}
export function useBadges({ enabled, owner, signal, goalsSignal, day, canPresent = true }) {
  const [geoEnabled, setGeoEnabled] = useState(() => presenceConsent(owner)),
    [geoMessage, setGeoMessage] = useState(''),
    geoRef = useRef({ owner, enabled: presenceConsent(owner), attempt: 0 });
  const [state, setState] = useState({
      owner: '',
      awards: [],
      total: 0,
      startedAt: null,
      presenceInfo: null,
      error: '',
      loading: false,
    }),
    [current, setCurrent] = useState(null),
    seen = useRef(new Set()),
    version = useRef(0),
    flight = useRef(false),
    ownerRef = useRef(owner);
  ownerRef.current = owner;
  const refresh = useCallback(
    async ({ locate = false } = {}) => {
      if (!enabled || !owner || flight.current || document.visibilityState === 'hidden') return;
      const id = version.current;
      flight.current = true;
      setState((s) => (s.owner === owner ? { ...s, loading: true } : s));
      try {
        let data = await api('/api/badges/check', {
          method: 'POST',
          body: { presence: true, catalogVersion: 4 },
        });
        if (id !== version.current || ownerRef.current !== owner) return;
        const consent = geoRef.current;
        if (
          consent.owner === owner &&
          consent.enabled &&
          data.presenceInfo?.isWorkday &&
          data.presenceInfo?.storeReady &&
          data.presenceInfo.status !== 'validated' &&
          (locate || Date.now() - consent.attempt > 900000)
        ) {
          consent.attempt = Date.now();
          setGeoMessage('Vérification de ta présence…');
          try {
            const location = await requestPresencePosition();
            if (
              id !== version.current ||
              ownerRef.current !== owner ||
              !geoRef.current.enabled ||
              geoRef.current.owner !== owner ||
              document.visibilityState === 'hidden'
            ) {
              if (id === version.current) setState((s) => ({ ...s, loading: false }));
              return;
            }
            data = await api('/api/badges/check', {
              method: 'POST',
              body: { presence: true, catalogVersion: 4, location },
            });
            setGeoMessage('');
          } catch (e) {
            if (id === version.current) setGeoMessage(e.message);
          }
        }
        if (id !== version.current || ownerRef.current !== owner) return;
        setState({
          owner,
          awards: Array.isArray(data.awards) ? data.awards : [],
          total: data.total || 0,
          startedAt: data.startedAt,
          presenceInfo: data.presenceInfo || null,
          error: '',
          loading: false,
        });
      } catch (e) {
        if (id === version.current)
          setState((s) => ({
            ...s,
            owner,
            loading: false,
            error: e.message || 'Badges indisponibles.',
          }));
      } finally {
        if (id === version.current) flight.current = false;
      }
    },
    [enabled, owner],
  );
  useEffect(() => {
    version.current++;
    flight.current = false;
    geoRef.current = { owner, enabled: presenceConsent(owner), attempt: 0 };
    setGeoEnabled(geoRef.current.enabled);
    setGeoMessage('');
    setCurrent(null);
    setState({
      owner,
      awards: [],
      total: 0,
      startedAt: null,
      presenceInfo: null,
      error: '',
      loading: false,
    });
    if (!enabled) return;
    void refresh();
    const sync = () => void refresh({ locate: true });
    const timer = setInterval(() => void refresh(), 60000);
    window.addEventListener?.('online', sync);
    document.addEventListener?.('visibilitychange', sync);
    return () => {
      version.current++;
      flight.current = false;
      clearInterval(timer);
      window.removeEventListener?.('online', sync);
      document.removeEventListener?.('visibilitychange', sync);
    };
  }, [enabled, owner, day, refresh]);
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => void refresh(), 6700);
    return () => clearTimeout(timer);
  }, [enabled, signal, goalsSignal, refresh]);
  useEffect(() => {
    if (!enabled || !canPresent || current || state.owner !== owner) return;
    const next = state.awards.find(
      (a) => !seen.current.has(seenKey(owner, a.id)) && !wasSeen(owner, a.id),
    );
    if (!next) return;
    setCurrent({ owner, award: next });
  }, [enabled, canPresent, current, state, owner]);
  const valid = state.owner === owner;
  const enablePresence = () => {
    savePresenceConsent(owner, true);
    geoRef.current = { owner, enabled: true, attempt: 0 };
    setGeoEnabled(true);
    setGeoMessage('');
    void refresh({ locate: true });
  };
  const disablePresence = () => {
    savePresenceConsent(owner, false);
    geoRef.current.enabled = false;
    setGeoEnabled(false);
    setGeoMessage('Vérifications désactivées. Les journées déjà validées sont conservées.');
  };
  return {
    geoEnabled: valid && geoEnabled,
    geoMessage: valid ? geoMessage : '',
    enablePresence,
    disablePresence,
    checkPresence: () => {
      setGeoMessage('');
      void refresh({ locate: true });
    },
    ...(valid ? state : { awards: [], total: 0, startedAt: null, error: '', loading: false }),
    award: enabled && canPresent && current?.owner === owner ? current.award : null,
    close: () => setCurrent(null),
    presented: (award) => {
      seen.current.add(seenKey(owner, award.id));
      try {
        localStorage.setItem(seenKey(owner, award.id), '1');
      } catch {}
    },
    refresh,
  };
}
