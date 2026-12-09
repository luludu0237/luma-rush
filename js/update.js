/* Luma Rush — détection et installation des nouvelles versions. Le rechargement n'a jamais lieu pendant une partie. */
'use strict';
(function (root) {
  // env : { sw (navigator.serviceWorker), bar, button, inMenu(), flush(), reload(), doc } — injectable pour les tests.
  function watch(env) {
    let asked = false, stale = false, reloaded = false;
    const reload = () => { if (reloaded) return; reloaded = true; env.flush(); env.reload(); };
    let waiting = null;
    const offer = w => { waiting = w; env.bar.hidden = false; };
    env.button.onclick = () => { if (stale) { reload(); return; } if (!waiting) return; asked = true; env.flush(); waiting.postMessage({ type: 'SKIP_WAITING' }); };
    const hadController = !!env.sw.controller; // première installation : rien à recharger
    env.sw.addEventListener('controllerchange', () => {
      if (!hadController) return;
      if (asked) reload();
      else { stale = true; env.bar.hidden = false; } // mise à jour lancée depuis un autre onglet : on propose, on n'impose pas
    });
    return env.sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const follow = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && env.sw.controller) offer(w); });
      if (reg.waiting && env.sw.controller) offer(reg.waiting);
      follow(reg.installing);
      reg.addEventListener('updatefound', () => follow(reg.installing));
      const check = () => { if (!env.doc.hidden) reg.update().catch(() => { /* hors ligne */ }); };
      env.doc.addEventListener('visibilitychange', check);
      return reg;
    }).catch(() => { /* le jeu marche aussi sans */ });
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { watch }; return; }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.LR_ADMIN !== true) { // ADMIN : jamais de service worker (ne doit pas toucher au jeu installé)
    const LR = root.LR;
    watch({ sw: navigator.serviceWorker, bar: LR.E.$('updateBar'), button: LR.E.$('updateBtn'), doc: document, flush: () => LR.P.persist(), reload: () => location.reload() });
  }
})(typeof window !== 'undefined' ? window : this);
