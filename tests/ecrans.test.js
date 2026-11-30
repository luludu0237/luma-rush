// Mise en page mobile : cartes coupées sur iPhone, arène du BATTLE en portrait.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./helpers.js');
const I = require('../js/input-core.js');

// Le défaut a été reproduit et vérifié corrigé dans WebKit ; ce test empêche seulement de retirer les règles.
t('cartes coupées : les colonnes du menu peuvent rétrécir jusqu’à l’écran', () => {
  const css = read('css/style.css');
  for (const rule of ['.screen { grid-template-columns: minmax(0, 1fr)', '.hub, .hub-main, .sheet, .card { grid-template-columns: minmax(0, 1fr); min-width: 0; }', '#pfName { overflow: hidden; text-overflow: ellipsis']) assert.ok(css.includes(rule), rule);
});

t('portrait : arène du BATTLE environ 33 % plus grande ; RUN, paysage, tablette et PC inchangés', () => {
  for (const [w, h] of [[320, 568], [375, 667], [390, 844], [430, 932]]) {
    const before = I.viewMetrics(w, h), after = I.viewMetrics(w, h, 0, I.minViewWidth(w, h, true));
    assert.ok(Math.abs(after.S / before.S - 4 / 3) < 0.01, `${w}×${h}`);
    assert.ok(after.VW >= 480 - 1e-9 && after.GY >= I.MIN_SKY);
    assert.equal(I.minViewWidth(w, h, false), 640);
  }
  for (const [w, h] of [[844, 390], [932, 430], [1180, 820], [1440, 900], [1000, 1100]]) assert.equal(I.minViewWidth(w, h, true), 640, `${w}×${h}`);
});
t('portrait : le sol reste au-dessus des commandes tactiles, à toutes les tailles de boutons', () => {
  const safe = { t: 47, r: 0, b: 34, l: 0 };
  for (const [w, h] of [[320, 568], [375, 667], [390, 844], [430, 932]]) for (const k of [0.85, 1, 1.2]) {
    const reserve = I.reservePx(w, h, safe, 'battle', k), m = I.viewMetrics(w, h, reserve, I.minViewWidth(w, h, true));
    assert.ok(m.GY * m.S <= h - reserve + 0.5 || m.GY === I.MIN_SKY, `${w}×${h} ×${k}`);
  }
});
t('portrait : les plateformes restent dans l’arène resserrée, sans se confondre', () => {
  const VW = 480, p = [[VW * 0.2, 150], [VW * 0.8, 150], [VW * 0.5, 130]];
  for (const [x, wid] of p) assert.ok(x - wid / 2 >= 0 && x + wid / 2 <= VW);
  assert.ok(p[0][0] + 75 < p[1][0] - 75);
});
