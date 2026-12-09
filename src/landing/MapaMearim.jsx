import L from 'leaflet';
import { MapContainer, TileLayer, Polyline, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { INITIAL_FEIRAS } from '../data/feiras';

// Trecho da Rua Mearim (vem do mesmo registro, id 49, usado pelo app)
const MEARIM = INITIAL_FEIRAS.find((f) => f.id === '49');
const TRECHO_MEARIM = MEARIM?.trecho ?? [
  [-22.923807, -43.259737],
  [-22.924313, -43.261316],
  [-22.923528, -43.261733],
];

const CENTRO_TRECHO = [-22.9239, -43.2607];

const ICONES_PONTOS = [1, 2, 3].map((numero) =>
  L.divIcon({
    className: 'map-pin-wrap',
    html: `<span class="map-pin-badge">${numero}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  }),
);

// Carregado sob demanda pela landing: o Leaflet só entra quando o mapa fica perto da tela.
export default function MapaMearim() {
  return (
    <MapContainer
      center={CENTRO_TRECHO}
      zoom={17}
      bounds={TRECHO_MEARIM.length > 0 ? TRECHO_MEARIM : undefined}
      boundsOptions={{ paddingTopLeft: [48, 48], paddingBottomRight: [72, 80] }}
      scrollWheelZoom={false}
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>'
      />
      {TRECHO_MEARIM.length > 1 && (
        <>
          <Polyline
            positions={TRECHO_MEARIM}
            pathOptions={{ color: '#FFFDF8', weight: 20, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
          />
          <Polyline
            positions={TRECHO_MEARIM}
            pathOptions={{ color: '#C73A22', weight: 11, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
          />
          <Polyline
            positions={TRECHO_MEARIM}
            pathOptions={{ color: '#FFFDF8', weight: 2.5, opacity: 1, dashArray: '1 16', lineCap: 'round' }}
          />
          {TRECHO_MEARIM.slice(0, 3).map((pos, idx) => (
            <Marker
              key={`mearim-pin-${idx + 1}`}
              position={pos}
              icon={ICONES_PONTOS[idx]}
              interactive={false}
              keyboard={false}
            />
          ))}
        </>
      )}
    </MapContainer>
  );
}
