// Botão voltar (Android, navegador): cada camada aberta por cima da tela (foto, folha,
// janela) ganha uma entrada no histórico, e voltar fecha só a de cima.
export function criarCamadas(janela) {
  const camadas = [];
  let entradas = janela.history.state?.camada ?? 0;
  let agendado = false;
  let voltando = false;

  // Adiado para o fim do ciclo: fechar uma camada e abrir outra em seguida (ou o
  // remount do StrictMode) não mexe no histórico.
  const agendar = () => {
    if (agendado) return;
    agendado = true;
    janela.setTimeout(sincronizar, 0);
  };

  const sincronizar = () => {
    agendado = false;
    if (voltando) return;
    while (entradas < camadas.length) {
      entradas += 1;
      janela.history.pushState({ ...janela.history.state, camada: entradas }, '');
    }
    if (entradas > camadas.length) {
      voltando = true;
      janela.history.go(camadas.length - entradas);
      entradas = camadas.length;
    }
  };

  janela.addEventListener('popstate', (evento) => {
    if (voltando) {
      voltando = false;
      agendar();
      return;
    }
    entradas = evento.state?.camada ?? 0;
    // De cima para baixo; cada uma sai da pilha quando o componente fecha.
    camadas.slice(entradas).reverse().forEach((camada) => camada.fechar());
    agendar();
  });

  return function abrir(fechar) {
    const camada = { fechar };
    camadas.push(camada);
    agendar();
    return () => {
      const i = camadas.indexOf(camada);
      if (i !== -1) camadas.splice(i, 1);
      agendar();
    };
  };
}
