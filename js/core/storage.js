// Sauvegardes dans IndexedDB, 3 emplacements, écriture différée
const DB = 'snoke-fc', ST = 'saves'; let dbp;
const open = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(ST, m), r = f(t.objectStore(ST)); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); }); };
export const put = (k, v) => tx('readwrite', s => s.put(v, k)); export const get = k => tx('readonly', s => s.get(k)); export const del = k => tx('readwrite', s => s.delete(k));
export const metas = async () => Promise.all([1, 2, 3].map(i => get('meta' + i).catch(() => null)));
const pack = async s => { if (!window.CompressionStream) return s; const st = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')); return new Response(st).arrayBuffer(); };
const unpack = async b => typeof b === 'string' ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
export async function saveGame(slot, G, meta) { const j = JSON.stringify(G); await put('g' + slot, await pack(j)); await put('meta' + slot, meta); }
export async function loadGame(slot) { const b = await get('g' + slot); return b ? JSON.parse(await unpack(b)) : null; } export const delGame = async s => { await del('g' + s); await del('meta' + s); };
