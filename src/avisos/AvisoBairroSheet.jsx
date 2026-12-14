import { useEffect, useMemo, useRef, useState } from 'react';
import AlcaArrastavel from '../components/AlcaArrastavel';
import AvisoPrivacidade from '../components/AvisoPrivacidade';
import useArrasto from '../hooks/useArrasto';
import useCamada from '../hooks/useCamada';
import {
  aceitarPrivacidade,
  ativarAviso,
  desativarAviso,
  lerAviso,
  mensagemParaCodigo,
  privacidadeAceita,
  resultadoDeExcecao,
  suporteAviso,
} from '../api';

const IMPEDIMENTOS = {
  'ios-instalar': 'No iPhone e no iPad, os avisos só funcionam com o app instalado: toque em Compartilhar, depois em “Adicionar à Tela de Início”, e abra o Olha a Feira por lá.',
  'sem-suporte': 'Este navegador não recebe avisos. Tente pelo Chrome, Edge, Firefox ou Safari atualizado.',
  bloqueado: 'Os avisos estão bloqueados. Libere as notificações deste site nas configurações do navegador.',
};

const BOTAO = 'w-full min-h-12 px-4 rounded-full font-extrabold text-sm focus-visible:ring-2 focus-visible:ring-verde outline-none disabled:opacity-50';

export default function AvisoBairroSheet({ markets, onFechar, onAviso }) {
  const bairros = useMemo(
    () => [...new Set(markets
      .filter((m) => !m.sugestao && !m.isCommunityAdded && (!m.status || m.status === 'ativa'))
      .map((m) => m.bairro))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [markets],
  );
  const [ativo, setAtivo] = useState('');
  const [bairro, setBairro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [pedindoPrivacidade, setPedindoPrivacidade] = useState(false);
  const [suporte, setSuporte] = useState(suporteAviso);
  const folhaRef = useRef(null);
  const arrasto = useArrasto(onFechar);
  useCamada(true, onFechar);

  useEffect(() => {
    let vivo = true;
    lerAviso().then((salvo) => {
      if (!vivo || !salvo) return;
      setAtivo(salvo);
      setBairro(salvo);
    });
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    const anterior = document.activeElement;
    folhaRef.current?.focus();
    return () => anterior?.focus?.();
  }, []);

  // Ao trocar de tela o botão focado some: devolve o foco para a folha.
  useEffect(() => {
    folhaRef.current?.focus();
  }, [pedindoPrivacidade]);

  const aoTeclar = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onFechar();
    }
    if (e.key !== 'Tab') return;
    const itens = e.currentTarget.querySelectorAll('button:not([disabled]), select:not([disabled])');
    if (!itens.length) return;
    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];
    if (e.shiftKey && (e.target === primeiro || e.target === folhaRef.current)) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && e.target === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  };

  const executar = async (tarefa) => {
    setEnviando(true);
    setErro('');
    try {
      await tarefa();
    } catch (e) {
      setErro(mensagemParaCodigo(resultadoDeExcecao(e).codigo));
    } finally {
      setEnviando(false);
    }
  };

  const ativar = () => executar(async () => {
    const res = await ativarAviso(bairro);
    if (res.codigo === 'ok') {
      onAviso(`Pronto! Você será avisado nos dias de feira em ${bairro}.`);
      onFechar();
    } else if (res.codigo === 'bloqueado') {
      setSuporte(suporteAviso());
      setErro('Sem a permissão de notificações não dá para avisar.');
    } else {
      setErro(mensagemParaCodigo(res.codigo));
    }
  });

  const desativar = () => executar(async () => {
    await desativarAviso();
    onAviso('Aviso desativado.');
    onFechar();
  });

  const enviar = (e) => {
    e.preventDefault();
    if (!bairro) return;
    if (!privacidadeAceita()) setPedindoPrivacidade(true);
    else ativar();
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-tinta/30" aria-hidden="true" onClick={onFechar} />
      <div
        ref={folhaRef}
        tabIndex={-1}
        onKeyDown={aoTeclar}
        role="dialog"
        aria-modal="true"
        aria-label="Avisar meu bairro"
        className="relative w-full max-w-md outline-none"
      >
        {pedindoPrivacidade ? (
          <AvisoPrivacidade
            acao="aviso"
            temPendente
            dentroDeDialogo
            mostrarAlca={false}
            onConfirmar={() => {
              aceitarPrivacidade();
              setPedindoPrivacidade(false);
              ativar();
            }}
            onCancelar={() => setPedindoPrivacidade(false)}
            className="relative max-h-[90dvh] overflow-y-auto sm:rounded-[28px]"
          />
        ) : (
          <div data-folha className="confirm-sheet bg-papel rounded-t-[28px] sm:rounded-[28px] pt-4 px-4 pb-6 max-h-[90dvh] overflow-y-auto shadow-[0_-8px_30px_rgba(59,42,32,0.15)] animate-fade-in motion-reduce:animate-none">
            <AlcaArrastavel onFechar={onFechar} className="-mt-4 pt-4 pb-4" />
            <div {...arrasto} className="touch-none">
              <h2 className="font-display text-[24px] leading-[1.08] font-extrabold tracking-[-0.04em] text-tinta mt-0 mb-2">
                Avisar meu bairro
              </h2>
              <p className="text-sm leading-6 text-tinta-2 mt-0 mb-4">
                Todo dia de feira no bairro escolhido, você recebe uma notificação de manhã.
              </p>
            </div>

            {suporte !== 'ok' ? (
              <p className="text-sm leading-6 font-bold text-tinta mt-0 mb-4" role="status">{IMPEDIMENTOS[suporte]}</p>
            ) : (
              <form onSubmit={enviar}>
                <label htmlFor="aviso-bairro" className="block text-xs font-extrabold text-tinta mb-2">Bairro</label>
                <select
                  id="aviso-bairro"
                  required
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  className="scheme-light block w-full h-12 px-4 mb-2 rounded-full bg-papel text-tinta text-base border border-linha focus-visible:ring-2 focus-visible:ring-verde outline-none"
                >
                  <option value="" className="bg-papel text-tinta">Escolha o bairro…</option>
                  {bairros.map((nome) => <option key={nome} value={nome} className="bg-papel text-tinta">{nome}</option>)}
                </select>
                <p className="text-xs leading-4 text-tinta-2 mt-0 mb-4">
                  Guardamos o bairro e o endereço de avisos deste navegador até você desativar.
                </p>
                <p className="text-xs font-bold text-tomate mt-0 mb-2 empty:hidden" role="alert">{erro}</p>
                <button type="submit" disabled={enviando || !bairro || bairro === ativo} className={`${BOTAO} mb-2 text-papel bg-tomate hover:bg-tomate/90`}>
                  {enviando ? 'Salvando…' : ativo && bairro !== ativo ? 'Trocar bairro' : ativo ? 'Aviso ativado' : 'Ativar aviso'}
                </button>
              </form>
            )}

            {ativo && (
              <button type="button" onClick={desativar} disabled={enviando} className={`${BOTAO} mb-2 text-verde-escuro bg-papel border border-linha hover:bg-creme`}>
                Desativar aviso
              </button>
            )}
            <button type="button" onClick={onFechar} className={`${BOTAO} text-tinta-2 hover:text-tinta`}>
              Fechar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
