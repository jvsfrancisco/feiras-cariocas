import assert from 'node:assert/strict';
import test from 'node:test';
import { adicionarCamadas, ajustarEstilo } from './mapaCamadas.js';

// Mapa falso: grava as chamadas que o MapLibre receberia.
function criarMapa(camadasDoEstilo = [{ id: 'water' }, { id: 'rotulo', type: 'symbol' }]) {
  const fontes = [];
  const camadas = [];
  const pinturas = [];
  return {
    fontes,
    camadas,
    pinturas,
    getStyle: () => ({ layers: camadasDoEstilo }),
    getLayer: (id) => camadasDoEstilo.some((l) => l.id === id),
    setPaintProperty: (id, prop, valor) => pinturas.push([id, prop, valor]),
    addSource: (id) => fontes.push(id),
    addLayer: (layer, antes) => camadas.push({ id: layer.id, antes }),
  };
}

test('adicionarCamadas cria as fontes do mapa', () => {
  const mapa = criarMapa();
  adicionarCamadas(mapa);
  assert.deepEqual(mapa.fontes, ['regioes', 'rota', 'desenho-trecho', 'feiras', 'feiras-trecho']);
});

test('camadas de área ficam abaixo do primeiro rótulo', () => {
  const mapa = criarMapa();
  adicionarCamadas(mapa);
  const ids = mapa.camadas.map((c) => c.id);
  assert.ok(ids.includes('trecho-faixa'));
  mapa.camadas
    .filter((c) => c.id.startsWith('regioes-') || c.id.startsWith('trecho-'))
    .forEach((c) => assert.equal(c.antes, 'rotulo', c.id));
});

test('rota e pontos de feira são adicionados por cima, sem beforeId', () => {
  const mapa = criarMapa();
  adicionarCamadas(mapa);
  const topo = mapa.camadas.filter((c) => c.antes === undefined).map((c) => c.id);
  assert.deepEqual(topo, ['rota-linha', 'desenho-contorno', 'desenho-linha', 'feiras-pontos', 'feiras-trecho-pontos']);
});

test('ajustarEstilo repinta só as camadas que existem', () => {
  const mapa = criarMapa([{ id: 'water' }]);
  ajustarEstilo(mapa);
  assert.deepEqual(mapa.pinturas, [['water', 'fill-color', '#DCEEF2']]);
});
