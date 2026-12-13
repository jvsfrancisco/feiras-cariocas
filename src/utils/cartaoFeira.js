import { tituloDaFeira } from './tituloFeira';

const LARGURA = 1080;
const ALTURA = 1350;
const CORES = { creme: '#FFF8EC', papel: '#FFFDF8', tinta: '#3B2A20', tintaSuave: '#7A6A5C', verde: '#5B7A3A', tomate: '#C73A22', manga: '#F28C28', linha: '#E6D8C5' };

function quebrar(ctx, texto, largura) {
  const linhas = [];
  let atual = '';
  for (const palavra of texto.split(/\s+/)) {
    const teste = atual ? `${atual} ${palavra}` : palavra;
    if (atual && ctx.measureText(teste).width > largura) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = teste;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

// Desenha o trecho da feira (lat/lng) dentro da caixa, sem mapa de tiles.
function desenharTrecho(ctx, pontos, x, y, w, h) {
  const lats = pontos.map(([lat]) => lat);
  const lngs = pontos.map(([, lng]) => lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const dx = (maxLng - minLng) * k;
  const dy = maxLat - minLat;
  const margem = 70;
  const escala = Math.min((w - 2 * margem) / Math.max(dx, 1e-9), (h - 2 * margem) / Math.max(dy, 1e-9));
  const ox = x + (w - dx * escala) / 2;
  const oy = y + (h - dy * escala) / 2;
  const ponto = ([lat, lng]) => [ox + (lng - minLng) * k * escala, oy + (maxLat - lat) * escala];
  const [x0, y0] = ponto(pontos[0]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  pontos.slice(1).forEach((p) => { const [px, py] = ponto(p); ctx.lineTo(px, py); });
  ctx.strokeStyle = CORES.verde;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  const [xf, yf] = ponto(pontos[pontos.length - 1]);
  ctx.fillStyle = CORES.tomate;
  ctx.beginPath(); ctx.arc(x0, y0, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CORES.tinta;
  ctx.beginPath(); ctx.arc(xf, yf, 22, 0, Math.PI * 2); ctx.fill();
}

// Cartão da feira em PNG (1080×1350), no estilo dos cartões de compartilhar.
export async function gerarCartaoFeira(market, todas) {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const ctx = canvas.getContext('2d');
  const sans = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  const pad = 80;
  const larguraTexto = LARGURA - 2 * pad;

  ctx.fillStyle = CORES.creme;
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  ctx.fillStyle = CORES.verde;
  ctx.fillRect(0, 0, LARGURA, 370);
  ctx.fillStyle = CORES.papel;
  ctx.font = `800 84px ${sans}`;
  ctx.textBaseline = 'top';
  quebrar(ctx, tituloDaFeira(market, todas), larguraTexto).slice(0, 2)
    .forEach((linha, i) => ctx.fillText(linha, pad, 56 + i * 96));
  ctx.fillStyle = CORES.manga;
  ctx.font = `700 46px ${sans}`;
  ctx.fillText(`${market.day} · ${market.hours}`, pad, 290);

  const mapa = { x: pad, y: 420, w: larguraTexto, h: 560 };
  ctx.fillStyle = CORES.papel;
  ctx.strokeStyle = CORES.linha;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(mapa.x, mapa.y, mapa.w, mapa.h, 32);
  ctx.fill();
  ctx.stroke();
  if (Array.isArray(market.trecho) && market.trecho.length >= 2) {
    desenharTrecho(ctx, market.trecho, mapa.x, mapa.y, mapa.w, mapa.h);
  } else {
    ctx.fillStyle = CORES.tomate;
    ctx.beginPath(); ctx.arc(LARGURA / 2, mapa.y + mapa.h / 2, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CORES.tintaSuave;
    ctx.font = `600 36px ${sans}`;
    ctx.textAlign = 'center';
    ctx.fillText('Local aproximado da feira', LARGURA / 2, mapa.y + mapa.h / 2 + 50);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = CORES.tintaSuave;
  ctx.font = `600 36px ${sans}`;
  ctx.fillText('Onde fica', pad, 1020);
  ctx.fillStyle = CORES.tinta;
  ctx.font = `800 56px ${sans}`;
  quebrar(ctx, market.address || '', larguraTexto).slice(0, 2)
    .forEach((linha, i) => ctx.fillText(linha, pad, 1080 + i * 68));
  ctx.font = `600 40px ${sans}`;
  ctx.fillStyle = CORES.tintaSuave;
  ctx.fillText(`${market.bairro} · Rio de Janeiro, RJ`, pad, 1230);

  ctx.fillStyle = CORES.linha;
  ctx.fillRect(pad, 1270, larguraTexto, 3);
  ctx.fillStyle = CORES.verde;
  ctx.font = `800 40px ${sans}`;
  ctx.fillText('Olha a Feira · olhafeira.tech', pad, 1290);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('cartao_vazio'))), 'image/png');
  });
}

export function textoDaFeira(market, todas) {
  return `${tituloDaFeira(market, todas)}: ${market.day}, ${market.hours}. ${market.address}, ${market.bairro}.`;
}

// Chama a folha de compartilhar do aparelho (WhatsApp incluído). Chamar direto do toque,
// sem await antes: no iOS a permissão do toque expira logo. O blob vem pronto de fora.
// Lança AbortError se a pessoa fechar a folha; qualquer outra falha cai no wa.me.
export function compartilharFeira(market, todas, blob) {
  const texto = `${textoDaFeira(market, todas)}\n${window.location.origin}`;
  const titulo = tituloDaFeira(market, todas);
  const wa = () => window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer');
  if (!navigator.share) { wa(); return Promise.resolve(); }
  const arquivo = blob && new File([blob], `feira-${market.id}.png`, { type: 'image/png' });
  const comArquivo = arquivo && navigator.canShare?.({ files: [arquivo] });
  return navigator.share(comArquivo ? { title: titulo, text: texto, files: [arquivo] } : { title: titulo, text: texto })
    .catch((falha) => {
      if (falha?.name === 'AbortError') throw falha;
      if (comArquivo) return navigator.share({ title: titulo, text: texto }).catch(() => wa());
      return wa();
    });
}
