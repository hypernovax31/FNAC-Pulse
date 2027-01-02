// Un même message pour les notifications système et les annonces dans l'application.
// Le catalogue stocke un nom d'affichage unique : son premier mot est utilisé comme prénom.
export function saleMessage(serviceName, sellerName, quantity = 1) {
  const rawService = typeof serviceName === 'string' ? serviceName.trim().replace(/\s+/g, ' ') : '';
  const rawSeller = typeof sellerName === 'string' ? sellerName.trim().replace(/\s+/g, ' ') : '';
  const service =
    rawService && rawService.toLocaleLowerCase('fr') !== 'un service' ? rawService : 'service';
  const firstName =
    rawSeller && rawSeller.toLocaleLowerCase('fr') !== 'un vendeur'
      ? rawSeller.split(' ')[0]
      : 'un vendeur';
  const count = Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 1;
  // Il n'existe pas d'emoji Unicode standard « trois doigts levés ».
  // Les combinaisons restent exactes, sans plafonner la quantité affichée.
  const gestures = {
    1: '👍',
    2: '✌️',
    3: '✌️☝️',
    4: '✌️✌️',
    5: '🖐️',
    6: '🖐️☝️',
    7: '🖐️✌️',
    8: '🖐️✌️☝️',
    9: '🖐️✌️✌️',
    10: '🖐️🖐️',
  };
  return `${count} ${service} ${count === 1 ? 'fait' : 'faits'} par ${firstName} ${gestures[count] || '🙌'}`;
}
