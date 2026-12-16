import { test } from 'node:test';
import assert from 'node:assert/strict';
import { antesDeEnviar, limparProps } from './telemetria.js';

test('remove propriedades de localização e de busca', () => {
  const limpo = limparProps({
    lat: -22.9, lng: -43.2, user_lat: 1, acuracia: 12, accuracy: 9, coordenadas: [1, 2], termo: 'rua x', busca: 'x',
    bairro: 'Tijuca', resultados: 3,
  });
  assert.deepEqual(limpo, { bairro: 'Tijuca', resultados: 3 });
});

test('oculta coordenadas dentro de URLs e de texto', () => {
  const limpo = limparProps({
    $external_click_url: 'https://maps.example/dir/?api=1&destination=-22.91234,-43.21234',
    $elements: [{ attr__href: 'https://maps.example/@-22.91234,-43.21234,15z', $el_text: 'Rota' }],
  });
  assert.ok(!JSON.stringify(limpo).includes('22.91234'));
  assert.ok(!JSON.stringify(limpo).includes('43.21234'));
  assert.equal(limpo.$elements[0].$el_text, 'Rota');
});

test('limpa properties, $set e $set_once sem perder o resto do evento', () => {
  const evento = antesDeEnviar({
    event: 'x',
    properties: { lat: 1, $lib: 'web' },
    $set: { lng: 2, a: 1 },
    $set_once: { $initial_current_url: 'https://olhafeira.tech/app?q=rua+secreta' },
  });
  assert.deepEqual(evento.properties, { $lib: 'web' });
  assert.deepEqual(evento.$set, { a: 1 });
  assert.ok(!evento.$set_once.$initial_current_url.includes('secreta'));
  assert.equal(antesDeEnviar(null), null);
});
