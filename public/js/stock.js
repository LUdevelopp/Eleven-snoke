// Mémoire de l'appareil : rien n'est envoyé ailleurs.

let ouverture;

function ouvrir() {
  ouverture ??= new Promise((ok, non) => {
    const r = indexedDB.open('conso-linky', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('jours', { keyPath: 'jour' });
      r.result.createObjectStore('reglages');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => non(r.error);
  });
  return ouverture;
}

async function transaction(magasins, mode, action) {
  const base = await ouvrir();
  return new Promise((ok, non) => {
    const tx = base.transaction(magasins, mode);
    const resultat = action(...magasins.map((m) => tx.objectStore(m)));
    tx.oncomplete = () => ok(resultat?.result);
    tx.onerror = tx.onabort = () => non(tx.error);
  });
}

export const lireJours = () => transaction(['jours'], 'readonly', (s) => s.getAll());
export const ecrireJours = (liste) => transaction(['jours'], 'readwrite', (s) => { for (const j of liste) s.put(j); });
export const lireReglage = (cle) => transaction(['reglages'], 'readonly', (s) => s.get(cle));
export const ecrireReglage = (cle, valeur) => transaction(['reglages'], 'readwrite', (s) => { s.put(valeur, cle); });
export const toutEffacer = () => transaction(['jours', 'reglages'], 'readwrite', (a, b) => { a.clear(); b.clear(); });
