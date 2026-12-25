// Türsteher: holt den Schlüssel aus der Adresse (#…), gibt ihn an den Service Worker und öffnet das Buch, sobald alles entschlüsselt im Gerät liegt.
// Auf dem Server liegen nur verschlüsselte Dateien. Der Teil hinter # verlässt das Gerät nie.
(async () => {
  const $ = (i) => document.getElementById(i), zeig = (n) => ['laden', 'einrichten', 'fragen'].forEach((x) => { $(x).hidden = x !== n; }), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, buch = () => location.replace('buch/index.html');
  if (!('serviceWorker' in navigator)) { $('stand').textContent = 'Dieser Browser kann den Reisebegleiter nicht ohne Netz öffnen. Bitte Safari nehmen.'; return; }
  let k = location.hash.slice(1), auf; const bereit = new Promise((j) => { auf = j; });
  navigator.serviceWorker.addEventListener('message', (e) => { const m = e.data || {}; if (m.art === 'stand' && m.von > 1) { $('balken').value = m.da / m.von; $('stand').textContent = `${Math.round(m.da / m.von * 100)} Prozent`; } if (m.art === 'antwort') auf(m); });
  try { await navigator.serviceWorker.register('sw.js'); } catch (e) { $('stand').textContent = 'Der Reisebegleiter ließ sich nicht einrichten. Bitte die Seite neu laden.'; return; }
  const r = await navigator.serviceWorker.ready, fragen = (was) => { r.active.postMessage(was); return bereit; };
  if (k && !app && !sessionStorage.getItem('kd-hier')) { zeig('einrichten'); $('kopie').onclick = async () => { try { await navigator.clipboard.writeText(k); $('kopiert').textContent = 'Kopiert.'; } catch (e) { $('kopiert').textContent = 'Das ging nicht. Bitte noch einmal tippen.'; } }; await new Promise((j) => { $('hier').onclick = j; }); zeig('laden'); }
  const a = await fragen({ art: 'oeffnen', k }); if (a.ok) return buch();
  if (a.grund === 'netz') { $('stand').textContent = 'Zum ersten Laden brauchst du einmal Internet.'; return; }
  zeig('fragen'); if (k) $('falsch').textContent = 'Dieser Schlüssel passt nicht.'; $('weiter').onclick = () => { const t = $('eingabe').value.trim().replace(/^.*#/, ''); if (t) { location.hash = t; location.reload(); } };
})();
