import { useEffect, useRef, useState } from 'react';
import AlcaArrastavel from './AlcaArrastavel';
import useArrasto from '../hooks/useArrasto';
import useCamada from '../hooks/useCamada';

export default function AvisoPrivacidade({
  temPendente = false,
  acao = 'confirmação',
  onConfirmar,
  onCancelar,
  onApagarDados,
  mostrarAlca = true,
  dentroDeDialogo = false,
  className = '',
  modoConsulta = false,
  tituloRef,
}) {
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const apagarRef = useRef(null);
  const confirmarRef = useRef(null);
  const fecharRef = useRef(null);
  const confirmouRef = useRef(false);
  // Dentro de um cartão ou modal (sem alça) quem arrasta é a folha de fora.
  const arrasto = useArrasto(onCancelar);
  useCamada(true, onCancelar);

  useEffect(() => {
    if (!modoConsulta) return;
    if (confirmandoExclusao) {
      confirmouRef.current = true;
      confirmarRef.current?.focus();
    } else if (confirmouRef.current) {
      apagarRef.current?.focus();
    }
  }, [confirmandoExclusao, modoConsulta]);

  useEffect(() => {
    if (excluindo) fecharRef.current?.focus();
  }, [excluindo]);

  const confirmarExclusao = async () => {
    setExcluindo(true);
    try {
      await onApagarDados();
      setConfirmandoExclusao(false);
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div
      data-folha={mostrarAlca ? true : undefined}
      role={dentroDeDialogo ? undefined : 'dialog'}
      aria-modal={modoConsulta ? 'true' : undefined}
      aria-labelledby={dentroDeDialogo ? undefined : 'privacy-title'}
      aria-describedby={dentroDeDialogo ? undefined : 'privacy-desc'}
      className={`confirm-sheet pointer-events-auto w-full max-w-md bg-papel rounded-t-[28px] pt-4 px-4 pb-6 flex flex-col animate-fade-in motion-reduce:animate-none ${className}`.trim()}
    >
      {mostrarAlca && <AlcaArrastavel onFechar={onCancelar} className="-mt-4 pt-4 pb-4" />}
      <div {...(mostrarAlca ? arrasto : {})} className={mostrarAlca ? 'touch-none' : undefined}>
      <p className="eyebrow text-[11px] font-extrabold tracking-[0.16em] uppercase text-tinta-2 mb-2">
        Privacidade e LGPD
      </p>
      <h2
        id="privacy-title"
        ref={tituloRef}
        tabIndex={-1}
        className="font-display text-[24px] leading-[1.08] font-extrabold tracking-[-0.04em] text-tinta mt-1 mb-2"
      >
        {modoConsulta ? 'Privacidade e dados' : <>Antes de compartilhar {acao === 'foto' ? 'sua foto' : acao === 'voto' ? 'seu voto' : acao === 'proposta' ? 'sua proposta' : acao === 'sugestão' ? 'sua sugestão' : acao === 'apoio' ? 'seu apoio' : acao === 'denúncia' ? 'sua denúncia' : acao === 'aviso' ? 'seu bairro' : 'sua confirmação'}</>}
      </h2>
      </div>
      <div id="privacy-desc" className="text-[12px] leading-[1.5] text-tinta-2 space-y-2 mb-4">
        <p className="m-0">
          <strong className="text-tinta">O que sai do aparelho:</strong> {acao === 'foto'
            ? 'código anônimo de sessão, sua foto e a posição medida para conferir presença. A coordenada exata não é salva.'
            : acao === 'sugestão'
            ? 'código anônimo de sessão, nome, endereço, bairro, dia, horário e a posição medida. O ponto da sugestão fica público quando ela é publicada.'
            : acao === 'aviso'
            ? 'código anônimo de sessão, o bairro escolhido e o endereço de avisos deste navegador. Sua localização não é usada.'
            : acao === 'proposta'
              ? 'código anônimo de sessão, o trecho proposto, o motivo e a posição medida para conferir presença. Sua coordenada exata não é salva.'
              : acao === 'denúncia'
                ? 'código anônimo de sessão e a sugestão denunciada.'
                : acao === 'apoio' || acao === 'voto'
                  ? 'código anônimo de sessão, seu voto e, se disponível, sua posição para verificar presença. Sua coordenada exata não é salva.'
                  : 'código anônimo de sessão (sem nome nem e-mail), sua resposta e a posição medida para conferir presença. O servidor guarda só a distância arredondada a 10 m, sem a coordenada exata.'} O Supabase registra IP apenas em logs técnicos de infraestrutura. Para medir o uso do site, o PostHog recebe visitas, cliques, tipo de aparelho e cidade aproximada (estimada pelo IP), com um identificador aleatório, sem a sua posição do GPS nem o texto da busca.
        </p>
        <p className="m-0">
          <strong className="text-tinta">O que é público:</strong> {acao === 'foto'
            ? 'sua foto, após a conferência quando necessária, sem identificador do seu aparelho.'
            : acao === 'sugestão'
            ? 'nome, endereço, bairro, dia, horário e ponto da sugestão após apoio presencial, sem identificador do seu aparelho.'
            : acao === 'aviso'
              ? 'nada. O bairro escolhido não aparece para outras pessoas.'
            : acao === 'apoio'
              ? 'a sugestão já publicada; seu voto entra no resultado sem identificador do seu aparelho.'
              : acao === 'denúncia'
                ? 'a denúncia não mostra seu aparelho nem seu nome.'
            : 'o agregado de confirmações da feira (e, quando ativos, trechos propostos, apoios e fotos), sem identificador do seu aparelho.'}
        </p>
        <p className="m-0">
          <strong className="text-tinta">Prazos e exclusão:</strong> {acao === 'foto'
            ? 'fotos em revisão sem decisão e fotos arquivadas somem em até 30 dias.'
            : acao === 'sugestão'
            ? 'sugestões pendentes sem apoio suficiente somem após 30 dias.'
            : acao === 'aviso'
            ? 'o bairro e o endereço ficam guardados até você desativar o aviso ou o navegador cancelar a inscrição.'
            : acao === 'proposta'
              ? 'propostas de trecho sem quórum expiram em 14 dias e sessões sem uso somem em 90 dias.'
              : 'confirmações duram 30 dias e sessões sem uso somem em 90 dias.'} Você pode apagar seus dados enviados.
        </p>
        {acao === 'foto' && <p className="m-0">Evite rostos e placas de carro. A foto fica pública.</p>}
      </div>

      {!modoConsulta && (
        <button
          type="button"
          onClick={onConfirmar}
          className="confirm-choice confirm-yes w-full h-12 min-h-12 mb-2 px-4 rounded-full font-extrabold text-sm text-papel bg-tomate hover:bg-tomate/90 transition-colors focus-visible:ring-2 focus-visible:ring-verde outline-none"
        >
          {temPendente ? (acao === 'foto' ? 'Concordar e escolher foto' : acao === 'voto' || acao === 'proposta' || acao === 'sugestão' || acao === 'apoio' || acao === 'denúncia' ? 'Concordar e enviar' : acao === 'aviso' ? 'Concordar e ativar' : 'Concordar e enviar resposta') : 'Entendi e concordo'}
        </button>
      )}

      {modoConsulta && confirmandoExclusao && (
        <p className="mb-2 text-center text-xs font-bold text-tinta" role="status">
          Apagar seus dados enviados deste aparelho e do servidor?
        </p>
      )}
      {onApagarDados && (!modoConsulta || !confirmandoExclusao) && (
        <button
          ref={apagarRef}
          type="button"
          onClick={modoConsulta ? () => setConfirmandoExclusao(true) : onApagarDados}
          className="confirm-choice w-full h-12 min-h-12 mb-2 px-4 rounded-full font-extrabold text-xs text-verde-escuro bg-papel border border-linha hover:bg-creme transition-colors focus-visible:ring-2 focus-visible:ring-verde outline-none"
        >
          Apagar meus dados enviados
        </button>
      )}

      {modoConsulta && confirmandoExclusao && (
        <>
          <button
            ref={confirmarRef}
            type="button"
            onClick={confirmarExclusao}
            disabled={excluindo}
            className="confirm-choice w-full h-12 min-h-12 mb-2 px-4 rounded-full font-extrabold text-xs text-papel bg-tomate hover:bg-tomate/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-verde outline-none"
          >
            {excluindo ? 'Apagando dados…' : 'Confirmar exclusão'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmandoExclusao(false)}
            disabled={excluindo}
            className="confirm-choice w-full h-12 min-h-12 mb-2 px-4 rounded-full font-extrabold text-xs text-verde-escuro bg-papel border border-linha hover:bg-creme disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-verde outline-none"
          >
            Cancelar exclusão
          </button>
        </>
      )}

      <button
        ref={fecharRef}
        type="button"
        onClick={onCancelar}
        className="confirm-choice confirm-later w-full h-12 min-h-12 mt-2 px-4 rounded-full text-xs font-extrabold text-tinta-2 hover:text-tinta focus-visible:ring-2 focus-visible:ring-verde outline-none"
      >
        {modoConsulta ? 'Fechar' : 'Cancelar'}
      </button>
    </div>
  );
}
