import assert from 'node:assert/strict';
import test from 'node:test';
import { circulo, lngLat, pontoDaFeira } from './mapaGeometria.js';

test('lngLat inverte [lat, lng] para [lng, lat]', () => {
  assert.deepEqual(lngLat([-22.9, -43.2]), [-43.2, -22.9]);
});

test('pontoDaFeira usa o centro do trecho quando existe', () => {
  const market = { trecho: [[-22.0, -43.0], [-22.2, -43.4]], lat: 1, lng: 1 };
  assert.deepEqual(pontoDaFeira(market), { lat: -22.1, lng: -43.2 });
});

test('pontoDaFeira cai para lat/lng quando não há trecho válido', () => {
  assert.deepEqual(pontoDaFeira({ trecho: [], lat: -22.9, lng: -43.2 }), { lat: -22.9, lng: -43.2 });
});

test('pontoDaFeira retorna null sem dados de posição', () => {
  assert.equal(pontoDaFeira(null), null);
  assert.equal(pontoDaFeira({ lat: 'x', lng: 1 }), null);
});

test('circulo fecha o anel e fica no raio pedido', () => {
  const lat = -22.9;
  const lng = -43.2;
  const anel = circulo([lat, lng], 40, 32);
  assert.equal(anel.length, 33);
  assert.deepEqual(anel[0], anel[32]);
  const [lngE] = anel[0];
  const dLngEsperado = 40 / (111320 * Math.cos((lat * Math.PI) / 180));
  assert.ok(Math.abs(lngE - lng - dLngEsperado) < 1e-12);
});
