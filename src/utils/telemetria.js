// Telemetria de uso (PostHog). Sem VITE_POSTHOG_KEY nada é baixado nem enviado.
// Regras: nunca enviar coordenada, texto de busca, payload de RPC ou id de usuário; nunca chamar identify().
const env = import.meta.env ?? {};
const CHAVE = env.VITE_POSTHOG_KEY;
const HOST = env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
const CHAVE_ORIGEM = 'olhafeira_origem';
const LIMITE_FILA = 50;

let posthog = null;
let iniciou = false;
let fila = [];

const PROP_PROIBIDA = /(^|_)(lat|lng|lon|latitude|longitude|acuracia|accuracy|coord[a-z]*|busca|termo)($|_)/i;
const COORDENADA = /-?\d{1,3}\.\d{3,}(\s*(,|%2C)\s*-?\d{1,3}\.\d{3,})/gi;
const PARAM_COORDENADA = /([?&](?:lat|lng|lon|q|query|origin|destination|ll)=)[^&#"\s]*/gi;

function limparValor(valor) {
  if (typeof valor === 'string') {
    return valor.replace(PARAM_COORDENADA, '$1[oculto]').replace(COORDENADA, '[oculto]');
  }
  if (Array.isArray(valor)) return valor.map(limparValor);
  if (valor && typeof valor === 'object' && !(valor instanceof Date)) return limparProps(valor);
  return valor;
}

export function limparProps(props) {
  const limpo = {};
  for (const [nome, valor] of Object.entries(props)) {
    if (PROP_PROIBIDA.test(nome)) continue;
    limpo[nome] = limparValor(valor);
  }
  return limpo;
}

export function antesDeEnviar(evento) {
  if (!evento) return evento;
  const limpo = { ...evento, properties: limparProps(evento.properties ?? {}) };
  if (evento.$set) limpo.$set = limparProps(evento.$set);
  if (evento.$set_once) limpo.$set_once = limparProps(evento.$set_once);
  return limpo;
}

export function iniciarTelemetria() {
  if (iniciou || !CHAVE || typeof window === 'undefined') return;
  iniciou = true;
  const carregar = () => {
    import('posthog-js')
      .then(({ default: ph }) => {
        ph.init(CHAVE, {
          api_host: HOST,
          persistence: 'localStorage',
          person_profiles: 'identified_only',
          respect_dnt: true,
          autocapture: true,
          capture_heatmaps: true,
          capture_pageview: true,
          capture_pageleave: true,
          capture_exceptions: false,
          disable_session_recording: true,
          disable_surveys: true,
          before_send: antesDeEnviar,
          loaded: (instancia) => { if (env.DEV) instancia.debug(); },
        });
        posthog = ph;
        const pendentes = fila;
        fila = [];
        for (const [nome, props] of pendentes) registrar(nome, props);
      })
      .catch(() => {
        // Bloqueador de anúncios ou rede: o app segue sem telemetria
        fila = [];
      });
  };
  // Fora do caminho crítico do primeiro carregamento
  if (window.requestIdleCallback) window.requestIdleCallback(carregar, { timeout: 2000 });
  else window.setTimeout(carregar, 500);
}

export function registrar(nome, props = {}) {
  if (!CHAVE) return;
  try {
    if (posthog) posthog.capture(nome, props);
    else if (fila.length < LIMITE_FILA) fila.push([nome, props]);
  } catch {
    // Telemetria nunca derruba o app
  }
}

export function limparTelemetria() {
  fila = [];
  try {
    posthog?.reset();
    for (const chave of Object.keys(localStorage)) {
      if (chave.startsWith('ph_')) localStorage.removeItem(chave);
    }
  } catch {
    // Armazenamento indisponível
  }
}

export function guardarOrigem(origem) {
  try {
    sessionStorage.setItem(CHAVE_ORIGEM, origem);
  } catch {
    // Armazenamento indisponível
  }
}

let abertura = false;
export function registrarAbertura() {
  if (abertura) return;
  abertura = true;
  let origem = 'direto';
  try {
    origem = sessionStorage.getItem(CHAVE_ORIGEM) || 'direto';
    sessionStorage.removeItem(CHAVE_ORIGEM);
  } catch {
    // Armazenamento indisponível
  }
  const instalado = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  registrar('app aberto', { origem, modo: instalado ? 'app instalado' : 'navegador' });
}
