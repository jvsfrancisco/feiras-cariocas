// Estilo e camadas do mapa principal (MapLibre). Recebe o objeto map; não depende de React.
export const PAPEL = '#FFFDF8';
export const COR_VERDE = '#5B7A3A';
// A partir deste zoom, a região de todas as feiras visíveis no filtro é desenhada.
export const ZOOM_REGIOES = 14;
// A partir deste zoom, os pinos numerados do trecho curado substituem o pino central da feira.

export const VAZIO = { type: 'FeatureCollection', features: [] };

// Corredor da rua em metros convertido em pixels por zoom (24 m ≈ 12 m de cada lado em Mearim).
// Piso de 16 px no contorno e 10 px na faixa nos zooms baixos para a faixa nunca virar um fio.
const LARGURA_CONTORNO_TRECHO = ['interpolate', ['linear'], ['zoom'], 12, 16, 15, 22, 16, 26, 17, 32, 18, 48, 20, 120];
const LARGURA_FAIXA_TRECHO = ['interpolate', ['linear'], ['zoom'], 12, 10, 15, 14, 16, 18, 17, 22, 18, 36, 20, 108];
// Proposta em votação: cerca de 60% da largura do vigente, com contorno papel por baixo.
const LARGURA_CONTORNO_PROPOSTA = ['interpolate', ['linear'], ['zoom'], 12, 10, 15, 14, 16, 16, 17, 20, 18, 30, 20, 72];
const LARGURA_FAIXA_PROPOSTA = ['interpolate', ['linear'], ['zoom'], 12, 6, 15, 8, 16, 11, 17, 13, 18, 22, 20, 65];

// Repinta de leve a água e os parques do positron. Cada camada só é tocada se existir.
export function ajustarEstilo(map) {
  const pintar = (id, prop, valor) => {
    if (map.getLayer(id)) map.setPaintProperty(id, prop, valor);
  };
  pintar('water', 'fill-color', '#DCEEF2');
  pintar('park', 'fill-color', '#E3E9DD');
}

export function adicionarCamadas(map) {
  // Faixas e áreas ficam abaixo dos rótulos do mapa, para o texto continuar legível.
  const primeiroRotulo = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  const antes = (layer) => map.addLayer(layer, primeiroRotulo);

  map.addSource('regioes', { type: 'geojson', data: VAZIO });
  map.addSource('rota', { type: 'geojson', data: VAZIO });
  map.addSource('desenho-trecho', { type: 'geojson', data: VAZIO });
  map.addSource('feiras', {
    type: 'geojson',
    data: VAZIO,
    cluster: true,
    clusterRadius: 48,
    clusterMaxZoom: 12,
  });
  // Feiras com trecho manual ficam fora do cluster para manter identidade em qualquer zoom.
  map.addSource('feiras-trecho', {
    type: 'geojson',
    data: VAZIO,
  });

  const linhaOsm = ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'manual'], false], ['!=', ['get', 'proposta'], true]];
  const linhaManual = ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'manual'], true], ['!=', ['get', 'proposta'], true]];
  const linhaProposta = ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'proposta'], true]];
  const arredondada = { 'line-cap': 'round', 'line-join': 'round' };

  // Mercado: preenchimento 20% e borda na cor do dia.
  antes({ id: 'regioes-area', type: 'fill', source: 'regioes', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': ['get', 'cor'], 'fill-opacity': 0.2 } });
  antes({ id: 'regioes-area-borda', type: 'line', source: 'regioes', filter: ['==', ['geometry-type'], 'Polygon'], layout: arredondada, paint: { 'line-color': ['get', 'cor'], 'line-width': 3, 'line-opacity': 0.9 } });

  // Faixa larga: contorno papel de 4 px por baixo (8 px a mais no total) e cor forte do dia por cima.
  antes({ id: 'regioes-contorno', type: 'line', source: 'regioes', filter: linhaOsm, layout: arredondada, paint: { 'line-color': PAPEL, 'line-width': ['case', ['get', 'destaque'], 20, 18], 'line-opacity': ['case', ['get', 'desenho'], 0.4, 1] } });
  antes({ id: 'regioes-faixa', type: 'line', source: 'regioes', filter: linhaOsm, layout: arredondada, paint: { 'line-color': ['get', 'cor'], 'line-width': ['case', ['get', 'destaque'], 12, 10], 'line-opacity': ['case', ['get', 'desenho'], 0.4, ['get', 'destaque'], 1, 0.9] } });

  // Trecho vigente (curado da Mearim com COR_MEARIM ou comunidade com cor do dia): faixa com contorno papel.
  antes({ id: 'trecho-contorno', type: 'line', source: 'regioes', minzoom: ZOOM_REGIOES, filter: linhaManual, layout: arredondada, paint: { 'line-color': PAPEL, 'line-width': LARGURA_CONTORNO_TRECHO, 'line-gap-width': 0, 'line-opacity': ['case', ['get', 'desenho'], 0.4, 1] } });
  antes({ id: 'trecho-faixa', type: 'line', source: 'regioes', minzoom: ZOOM_REGIOES, filter: linhaManual, layout: arredondada, paint: { 'line-color': ['get', 'cor'], 'line-width': LARGURA_FAIXA_TRECHO, 'line-opacity': ['case', ['get', 'desenho'], 0.4, 1] } });

  // Proposta aberta em votação: mais estreita (~60% do vigente), contorno papel por baixo, tracejada, na mesma cor.
  antes({ id: 'trecho-proposta-contorno', type: 'line', source: 'regioes', minzoom: ZOOM_REGIOES, filter: linhaProposta, layout: arredondada, paint: { 'line-color': PAPEL, 'line-width': LARGURA_CONTORNO_PROPOSTA, 'line-gap-width': 0 } });
  antes({ id: 'trecho-proposta-faixa', type: 'line', source: 'regioes', minzoom: ZOOM_REGIOES, filter: linhaProposta, layout: arredondada, paint: { 'line-color': ['get', 'cor'], 'line-width': LARGURA_FAIXA_PROPOSTA, 'line-dasharray': [2, 1.5] } });

  map.addLayer({ id: 'rota-linha', type: 'line', source: 'rota', layout: arredondada, paint: { 'line-color': COR_VERDE, 'line-width': 6, 'line-opacity': 0.8, 'line-dasharray': [1.5, 1.5] } });
  map.addLayer({ id: 'desenho-contorno', type: 'line', source: 'desenho-trecho', layout: arredondada, paint: { 'line-color': PAPEL, 'line-width': 9 } });
  map.addLayer({ id: 'desenho-linha', type: 'line', source: 'desenho-trecho', layout: arredondada, paint: { 'line-color': ['get', 'cor'], 'line-width': 5 } });
  map.addLayer({ id: 'feiras-pontos', type: 'circle', source: 'feiras', paint: { 'circle-radius': 0, 'circle-opacity': 0 } });
  map.addLayer({ id: 'feiras-trecho-pontos', type: 'circle', source: 'feiras-trecho', paint: { 'circle-radius': 0, 'circle-opacity': 0 } });
}
