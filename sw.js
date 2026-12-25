// Entschlüsselt die Reise einmal ins Gerät und bedient es von dort, unter buch/. AES-256-GCM; jede Datei beginnt mit 12 Byte Anfangswert.
const TUER = 'kd-reise-tuer-2', TEIL = ['./', 'index.html', 'laden.js', 'symbol.png']; let voll = [0, 1], arbeit = null;
const db = () => new Promise((j, n) => { const r = indexedDB.open('kd-unterwegs', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => j(r.result); r.onerror = () => n(r.error); });
const lies = async (k) => { const d = await db(); return new Promise((j, n) => { const q = d.transaction('s').objectStore('s').get(k); q.onsuccess = () => j(q.result); q.onerror = () => n(q.error); }); };
const merk = async (k, v) => { const d = await db(); return new Promise((j, n) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(v, k); t.oncomplete = () => j(); t.onerror = () => n(t.error); }); };
const roh = (t) => { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const melden = async (m) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); };
async function auf(name, key) { const r = await fetch(name, { cache: 'no-store' }); if (!r.ok) throw new Error('netz'); const b = await r.arrayBuffer(); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)); }
// Lädt die aktuelle Fassung ganz, erst dann gilt sie; bricht das Netz ab, bleibt die alte
async function holen(key) { const l = JSON.parse(new TextDecoder().decode(await auf('d/liste.bin', key))), alt = await lies('fassung'); if (alt === l.fassung) { voll = [1, 1]; return; } const lager = await caches.open('kd-reise-' + l.fassung); voll = [0, l.dateien.length]; const reihe = [...l.dateien];
  const einer = async () => { while (reihe.length) { const [pfad, bin, typ] = reihe.shift(), u = new URL('buch/' + pfad, self.registration.scope).href; if (!(await lager.match(u))) await lager.put(u, new Response(await auf('d/' + bin, key), { headers: { 'Content-Type': typ } })); voll[0]++; if (voll[0] % 4 === 0 || voll[0] === voll[1]) melden({ art: 'stand', da: voll[0], von: voll[1] }); } };
  await Promise.all([1, 2, 3, 4].map(einer)); await merk('fassung', l.fassung); for (const k of await caches.keys()) if (k.startsWith('kd-reise-') && k !== TUER && k !== 'kd-reise-' + l.fassung) await caches.delete(k); }
const laden = (key) => (arbeit = arbeit || holen(key).finally(() => { arbeit = null; }));
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(TUER).then((c) => c.addAll(TEIL.map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('kd-reise-tuer') && k !== TUER) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => e.waitUntil((async () => { const da = await lies('fassung');
  if (e.data === 'stand') { const key = await lies('key'); try { if (key) await laden(key); } catch (x) { if (da) voll = [1, 1]; } return melden({ art: 'stand', da: voll[0], von: voll[1] }); }
  if (e.data && e.data.art === 'oeffnen') { let key = await lies('key'); if (e.data.k) try { key = await crypto.subtle.importKey('raw', roh(e.data.k), 'AES-GCM', false, ['decrypt']); } catch (x) { key = null; }
    if (!key) return e.source.postMessage({ art: 'antwort', ok: false, grund: 'schluessel' });
    if (da && await caches.has('kd-reise-' + da)) { e.source.postMessage({ art: 'antwort', ok: true }); return laden(key).catch(() => {}); }
    try { await laden(key); await merk('key', key); e.source.postMessage({ art: 'antwort', ok: true }); } catch (x) { e.source.postMessage({ art: 'antwort', ok: false, grund: x.message === 'netz' || x instanceof TypeError ? 'netz' : 'schluessel' }); } } })()));
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/d/')) return; e.respondWith((async () => { const im = u.href.startsWith(new URL('buch/', self.registration.scope).href), r = await caches.match(e.request, { ignoreSearch: true }); if (r) return r; if (im && e.request.mode === 'navigate') return Response.redirect(self.registration.scope); return fetch(e.request); })()); });
