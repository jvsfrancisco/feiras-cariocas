import { centroDoTrecho } from './geocoding.js';

// Converte [lat, lng] (como o app guarda) para [lng, lat] (ordem do MapLibre).
export const lngLat = ([lat, lng]) => [lng, lat];

// Ponto de referência da feira: centro do trecho, ou lat/lng guardados se não houver trecho.
export function pontoDaFeira(market) {
  if (!market) return null;
  const centro = centroDoTrecho(market.trecho);
  if (centro) return centro;
  if (Number.isFinite(market.lat) && Number.isFinite(market.lng)) {
    return { lat: market.lat, lng: market.lng };
  }
  return null;
}

// Círculo de raio fixo (metros) como polígono, para mercados sem contorno no OSM.
export function circulo([lat, lng], raio = 40, passos = 32) {
  const dLat = raio / 111320;
  const dLng = raio / (111320 * Math.cos((lat * Math.PI) / 180));
  const anel = [];
  for (let i = 0; i <= passos; i += 1) {
    const a = (i / passos) * 2 * Math.PI;
    anel.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return anel;
}
