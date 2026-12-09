/* Produits du commerce : lecture des codes-barres et valeurs nutritives d'Open Food Facts.
 * Open Food Facts est une base libre et collaborative (licence ODbL) qui contient beaucoup de produits
 * vendus en Suisse (Migros, Coop, Denner, Lidl…). Migros et Coop n'ouvrent pas leurs propres données. */
(function () {
  const RC = window.RC = window.RC || {};
  const WORLD = 'https://world.openfoodfacts.org', SWISS = 'https://ch.openfoodfacts.org';
  const FIELDS = 'code,product_name,product_name_fr,product_name_de,product_name_it,generic_name_fr,brands,nutriments,serving_quantity,serving_size,quantity,product_quantity,image_front_small_url';

  const num = v => { const n = Number(v); return v === '' || v == null || !isFinite(n) ? null : n; };
  const r1 = x => Math.round(x * 10) / 10;
  // Les virgules, « et », « avec »… séparent les aliments dans le journal : on les retire des noms de produits.
  const clean = s => String(s || '').replace(/[\n;,+&()[\]"«»]/g, ' ').replace(/\s(et|avec|and|und)\s/gi, ' ').replace(/\s+/g, ' ').trim();

  // Fiche Open Food Facts → produit simplifié (valeurs pour 100 g ou 100 ml). null si pas de valeurs nutritives.
  function fromOFF(p) {
    if (!p) return null;
    const n = p.nutriments || {};
    let kcal = num(n['energy-kcal_100g']);
    if (kcal == null && num(n.energy_100g) != null) kcal = num(n.energy_100g) / 4.184; // énergie donnée en kJ
    const pr = num(n.proteins_100g), c = num(n.carbohydrates_100g), f = num(n.fat_100g);
    if (kcal == null && pr == null && c == null && f == null) return null;
    const name = clean(p.product_name_fr || p.product_name || p.product_name_de || p.product_name_it || p.generic_name_fr);
    if (!name) return null;
    const brand = clean(String(p.brands || '').split(',')[0]);
    let serving = num(p.serving_quantity); if (!(serving > 0 && serving <= 2000)) serving = null;
    let pack = num(p.product_quantity); if (!(pack > 0 && pack <= 5000)) pack = null;
    const liquid = /\d\s*(ml|cl|dl|l)\b/i.test((p.serving_size || '') + ' ' + (p.quantity || ''));
    return {
      code: String(p.code || ''), name, brand, unit: liquid ? 'ml' : 'g',
      kcal: Math.round(kcal != null ? kcal : (pr || 0) * 4 + (c || 0) * 4 + (f || 0) * 9),
      p: r1(pr || 0), c: r1(c || 0), f: r1(f || 0),
      serving: serving ? Math.round(serving) : null, pack: pack ? Math.round(pack) : null,
      img: /^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url || '') ? p.image_front_small_url : '',
    };
  }

  async function getJSON(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }

  // Recherche par code-barres. Renvoie { product } si trouvé avec des valeurs, { missing: true } sinon.
  // Lance une erreur si le réseau ne répond pas.
  async function lookup(code) {
    const j = await getJSON(`${WORLD}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
    const prod = j && j.product ? fromOFF(Object.assign({ code }, j.product)) : null;
    return prod ? { product: prod } : { missing: true };
  }

  // Recherche par nom : d'abord les produits vendus en Suisse, puis le monde entier si rien.
  // L'API limite le nombre de recherches : on ne cherche que quand l'utilisateur appuie sur « Chercher ».
  async function search(q) {
    const qs = `/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&fields=${FIELDS}`;
    let j = await getJSON(SWISS + qs);
    let list = ((j && j.products) || []).map(fromOFF).filter(Boolean);
    if (!list.length) { j = await getJSON(WORLD + qs); list = ((j && j.products) || []).map(fromOFF).filter(Boolean); }
    const seen = new Set();
    return list.filter(x => x.code && !seen.has(x.code) && seen.add(x.code));
  }

  // Nom écrit dans le journal : le nom du produit suivi de la marque (« Farmer Crunchy Honig Migros »).
  function labelFor(prod, taken) {
    const base = prod.brand && !prod.name.toLowerCase().includes(prod.brand.toLowerCase()) ? `${prod.name} ${prod.brand}` : prod.name;
    let label = base;
    if (taken && taken(label)) label = `${base} ${String(prod.code).slice(-4)}`;
    return label;
  }

  // Codes EAN-13 / EAN-8 / UPC : la dernière chiffre est une clé de contrôle (évite les lectures erronées).
  function validCode(code) {
    if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
    const d = code.split('').map(Number), check = d.pop();
    const sum = d.reverse().reduce((s, x, i) => s + x * (i % 2 === 0 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === check;
  }

  /* ---------- Lecteur de code-barres (caméra) ---------- */
  const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  let detectorPromise = null;
  function loadScript(src) {
    return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  // Android (Chrome) a un lecteur intégré. Sinon (iPhone, Firefox), on charge un lecteur inclus dans l'app.
  function getDetector() {
    if (detectorPromise) return detectorPromise;
    detectorPromise = (async () => {
      if ('BarcodeDetector' in window) {
        try {
          const ok = await window.BarcodeDetector.getSupportedFormats();
          if (ok.includes('ean_13')) return new window.BarcodeDetector({ formats: FORMATS.filter(f => ok.includes(f)) });
        } catch (e) { /* lecteur intégré inutilisable */ }
      }
      if (!window.BarcodeDetectionAPI) await loadScript('js/vendor/barcode-detector.js');
      const api = window.BarcodeDetectionAPI;
      const wasm = new URL('js/vendor/zxing_reader.wasm', document.baseURI).href;
      api.prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasm : prefix + path) } });
      return new api.BarcodeDetector({ formats: FORMATS });
    })();
    detectorPromise.catch(() => { detectorPromise = null; });
    return detectorPromise;
  }

  // Démarre la caméra dans <video> et appelle onCode(code) au premier code valide lu deux fois de suite.
  // Renvoie une fonction stop(). Lance une erreur (err.name = NotAllowedError…) si la caméra est refusée.
  async function startScan(video, onCode) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { const e = new Error('no camera'); e.name = 'NoCamera'; throw e; }
    const [detector, stream] = await Promise.all([getDetector(), navigator.mediaDevices.getUserMedia({
      audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    })]);
    let stopped = false, last = '', timer = null;
    const stop = () => { stopped = true; clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); video.srcObject = null; };
    video.srcObject = stream; video.setAttribute('playsinline', ''); video.muted = true;
    await video.play().catch(() => {});
    const tick = async () => {
      if (stopped) return;
      try {
        if (video.readyState >= 2) {
          const codes = await detector.detect(video);
          const hit = codes.map(c => c.rawValue).find(validCode);
          if (hit && hit === last) { stop(); onCode(hit); return; }
          last = hit || last;
        }
      } catch (e) { /* image pas prête */ }
      if (!stopped) timer = setTimeout(tick, 120);
    };
    tick();
    return stop;
  }

  RC.products = { lookup, search, labelFor, validCode, startScan, getDetector, fromOFF };
})();
