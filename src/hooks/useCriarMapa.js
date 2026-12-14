import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { pontoDaFeira } from '../utils/mapaGeometria';
import { adicionarCamadas, ajustarEstilo } from '../utils/mapaCamadas';

// Mapa vetorial gratuito e sem chave: OpenFreeMap, estilo "positron" (claro e minimalista).
const ESTILO = 'https://tiles.openfreemap.org/styles/positron';
const CENTRO_RIO = [-43.2096, -22.9035]; // [lng, lat] centro do Rio de Janeiro

function caixaDasFeiras(markets) {
  const b = new maplibregl.LngLatBounds();
  markets.forEach((market) => {
    const p = pontoDaFeira(market);
    if (p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) {
      b.extend([p.lng, p.lat]);
    }
  });
  return b.isEmpty() ? null : b;
}

// Cria o mapa uma vez e liga os eventos. Os callbacks ficam sempre atualizados por ref,
// então o mapa não é recriado quando a tela re-renderiza.
export default function useCriarMapa({
  containerRef,
  mapRef,
  markets,
  temPosicaoUsuario,
  aoZoom,
  aoCarregar,
  aoErro,
  aoClicar,
  aoDesmontar,
}) {
  const callbacks = useRef({});
  useEffect(() => {
    callbacks.current = { aoZoom, aoCarregar, aoErro, aoClicar, aoDesmontar };
  });

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: ESTILO,
      center: CENTRO_RIO,
      zoom: 11,
      attributionControl: false, // a atribuição fica numa barra fixa abaixo do mapa
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    mapRef.current = map;

    if (!temPosicaoUsuario) {
      const b = caixaDasFeiras(markets);
      if (b) {
        map.fitBounds(b, {
          padding: { top: 136, bottom: 96, left: 24, right: 24 },
          maxZoom: 13,
          duration: 0,
        });
      }
    }

    const reportarZoom = () => callbacks.current.aoZoom?.(map.getZoom());
    map.on('load', () => {
      ajustarEstilo(map);
      adicionarCamadas(map);
      reportarZoom();
      callbacks.current.aoCarregar?.();
    });
    map.on('zoom', reportarZoom);
    map.on('moveend', reportarZoom);
    map.on('click', (e) => callbacks.current.aoClicar?.(e.lngLat));
    map.on('error', (e) => callbacks.current.aoErro?.(map, e));

    return () => {
      callbacks.current.aoDesmontar?.();
      mapRef.current = null;
      map.remove();
    };
    // Enquadramento inicial usa as feiras e a posição presentes na montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
