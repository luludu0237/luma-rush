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
