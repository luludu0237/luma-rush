/* Luma Rush — traduction. Le jeu est écrit en français ; en anglais, ce module traduit ce qui s'affiche :
   la page (observée au fil des changements) et les textes dessinés sur le canvas. Changer de langue recharge le jeu. */
'use strict';
(function (root) {
  function makeTranslator(lang) {
    const exact = new Map();
    for (const line of lang.pairs.split('\n')) { const i = line.indexOf('|'); if (i > 0) exact.set(line.slice(0, i), line.slice(i + 1)); }
    const cache = new Map();
    function core(s, depth) {
      const hit = exact.get(s);
      if (hit !== undefined) return hit;
      for (const [re, out, raw] of lang.patterns) {
        const m = re.exec(s);
        if (m) return out.replace(/\$(\d)/g, (_, n) => ((raw || []).includes(+n) || depth > 3 ? m[n] : tr(m[n], depth + 1)));
      }
      // Texte composé : chaque partie est traduite séparément.
      for (const sep of [' · ', ' — ']) if (s.includes(sep)) return s.split(sep).map(p => tr(p, depth + 1)).join(sep);
      return null;
    }
    function tr(v, depth = 0) {
      if (typeof v !== 'string' || !v) return v;
      const key = v.replace(/­/g, '');
      // Les espaces et séparateurs en bordure sont conservés tels quels.
      const m = /^((?:[\s·—]| )*)([\s\S]*?)((?:[\s·—]| )*)$/.exec(key);
      if (!m[2]) return v;
      let out = exact.get(m[2]);
      if (out === undefined) out = core(m[2], depth);
      return out === null ? v : m[1] + out + m[3];
    }
    return v => {
      let out = cache.get(v);
      if (out === undefined) { out = tr(v); if (cache.size > 3000) cache.clear(); cache.set(v, out); }
      return out;
    };
  }
  // Langue : le choix du joueur ; sinon le français pour une progression existante (rien ne change sans lui),
  // et la langue de l'appareil pour un nouveau joueur.
  const pickLang = (save, deviceLang) => (save.lang === 'fr' || save.lang === 'en' ? save.lang : save.stats.games > 0 || /^fr/i.test(deviceLang || '') ? 'fr' : 'en');

  if (typeof module !== 'undefined' && module.exports) { module.exports = { makeTranslator, pickLang }; return; }

  const LR = root.LR, I18n = (LR.I18n = { lang: 'fr' });
  LR.T = v => v;
  const ATTRS = ['aria-label', 'placeholder', 'title'];
  // Jamais traduits : pseudos, noms de groupes, codes, saisies du joueur.
  const SKIP = '[translate="no"], script, style, textarea, code';
  function start() {
    I18n.lang = 'en';
    const t = (LR.T = makeTranslator(LR.LANG_EN));
    document.documentElement.lang = 'en';
    const textNode = n => { if (!n.parentElement || n.parentElement.closest(SKIP)) return; const out = t(n.nodeValue); if (out !== n.nodeValue) n.nodeValue = out; };
    const attrs = el => { for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const out = t(v); if (out !== v) el.setAttribute(a, out); } } };
    const walk = node => {
      if (node.nodeType === 3) { textNode(node); return; }
      if (node.nodeType !== 1) return;
      attrs(node);
      for (const el of node.querySelectorAll('[aria-label], [placeholder], [title]')) attrs(el);
      const it = document.createTreeWalker(node, 4);
      for (let n = it.nextNode(); n; n = it.nextNode()) textNode(n);
    };
    walk(document.body);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') textNode(m.target);
        else if (!m.target.closest(SKIP) || m.target.tagName === 'TEXTAREA') attrs(m.target);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    // Textes dessinés dans le jeu (annonces, noms au-dessus des ennemis, image de partage).
    const proto = root.CanvasRenderingContext2D && root.CanvasRenderingContext2D.prototype;
    if (proto) for (const fn of ['fillText', 'strokeText', 'measureText']) { const orig = proto[fn]; proto[fn] = function (text, ...rest) { return orig.call(this, typeof text === 'string' ? t(text) : text, ...rest); }; }
    if (LR.E) LR.E.fmt = n => Math.floor(n).toLocaleString('en-US');
  }
  I18n.start = start;
  I18n.pickLang = pickLang;
  if (LR.P && pickLang(LR.P.save, navigator.language) === 'en') start();
})(typeof window !== 'undefined' ? window : this);
