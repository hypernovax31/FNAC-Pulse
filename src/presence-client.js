const key = (owner) => `fnac-pulse-geo-presence-consent:${owner}`;
export function presenceConsent(owner) {
  try {
    return !!owner && localStorage.getItem(key(owner)) === '1';
  } catch {
    return false;
  }
}
export function savePresenceConsent(owner, enabled) {
  try {
    if (enabled) localStorage.setItem(key(owner), '1');
    else localStorage.removeItem(key(owner));
  } catch {}
}
export function requestPresencePosition(nav = globalThis.navigator) {
  return new Promise((resolve, reject) => {
    if (!nav?.geolocation?.getCurrentPosition) {
      reject(Error('La géolocalisation n’est pas disponible sur cet appareil.'));
      return;
    }
    nav.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        }),
      (error) =>
        reject(
          Error(
            error.code === 1
              ? 'Localisation refusée. Tu peux l’autoriser dans les réglages du navigateur ou de la PWA.'
              : error.code === 3
                ? 'La position n’a pas été trouvée à temps. Réessaie près d’une fenêtre ou de l’entrée du magasin.'
                : 'Position indisponible. Réessaie avec un meilleur signal GPS.',
          ),
        ),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  });
}
export const PRESENCE_MESSAGES = {
  validated: 'Journée de présence validée en magasin.',
  rest: 'Jour hors planning : aucune présence à valider aujourd’hui.',
  needed: 'Ouvre la PWA en magasin et active la localisation pour valider ta journée.',
  outside: 'Tu es hors du périmètre de 200 mètres du magasin. Aucune journée ajoutée.',
  inaccurate:
    'Position trop imprécise pour confirmer les 200 mètres. Réessaie avec un meilleur signal GPS.',
  stale: 'La position est trop ancienne. Relance une vérification.',
  invalid: 'La position reçue est invalide. Réessaie.',
  'store-missing':
    'Les coordonnées du magasin manquent. Un administrateur doit les renseigner dans Magasins.',
};
