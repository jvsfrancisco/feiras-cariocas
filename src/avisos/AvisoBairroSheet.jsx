import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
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

const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const BOTAO ='w-full min-h-12 px-4 rounded-full font-extrabold text-sm focus-visible:ring-2 focus-visible:ring-verde outline-none disabled:opacity-50';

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
  const [listaAberta, setListaAberta] = useState(false);
  const [busca, setBusca] = useState('');
  const termo = semAcento(busca.trim());
  const visiveis = termo ? bairros.filter((nome) => semAcento(nome).includes(termo)) : bairros;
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
      // Com a lista aberta, Esc fecha só a lista
      if (listaAberta) setListaAberta(false);
      else onFechar();
    }
    if (e.key !== 'Tab') return;
    const itens = e.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled])');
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
                <span id="aviso-bairro-rotulo" className="block text-xs font-extrabold text-tinta mb-2">Bairro</span>
                {/* Lista própria: o picker do <select> no celular é do sistema e não aceita estilo. */}
                <button
                  type="button"
                  aria-expanded={listaAberta}
                  aria-controls="aviso-bairro-lista"
                  aria-labelledby="aviso-bairro-rotulo aviso-bairro-valor"
                  onClick={() => setListaAberta((v) => !v)}
                  className="flex items-center justify-between gap-2 w-full h-12 px-4 mb-2 rounded-full bg-papel text-base text-left border border-linha focus-visible:ring-2 focus-visible:ring-verde outline-none"
                >
                  <span id="aviso-bairro-valor" className={`truncate ${bairro ? 'text-tinta' : 'text-tinta-2'}`}>{bairro || 'Escolha o bairro…'}</span>
                  <ChevronDown size={16} strokeWidth={2.5} aria-hidden="true" className={`shrink-0 text-tinta-2 transition-transform motion-reduce:transition-none ${listaAberta ? 'rotate-180' : ''}`} />
                </button>
                {listaAberta && (
                  <div id="aviso-bairro-lista" className="mb-2 rounded-[24px] border border-linha bg-papel overflow-hidden">
                    <div className="p-2 border-b border-linha">
                      <input
                        type="search"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Buscar bairro"
                        aria-label="Buscar bairro"
                        className="w-full h-10 px-4 rounded-full bg-creme text-tinta text-base placeholder:text-tinta-2 outline-none focus-visible:ring-2 focus-visible:ring-verde"
                      />
                    </div>
                    <div role="group" aria-label="Bairros" className="max-h-64 overflow-y-auto overscroll-contain p-2">
                      {visiveis.map((nome) => (
                        <button
                          key={nome}
                          type="button"
                          aria-pressed={bairro === nome}
                          onClick={() => { setBairro(nome); setListaAberta(false); setBusca(''); }}
                          className={`flex items-center justify-between gap-2 w-full min-h-12 px-4 rounded-full text-base text-left text-tinta outline-none focus-visible:ring-2 focus-visible:ring-verde ${bairro === nome ? 'bg-areia font-extrabold' : 'hover:bg-creme'}`}
                        >
                          <span className="truncate">{nome}</span>
                          {bairro === nome && <Check size={16} strokeWidth={2.5} aria-hidden="true" className="shrink-0 text-verde" />}
                        </button>
                      ))}
                      {!visiveis.length && <p className="text-sm leading-6 text-tinta-2 px-4 py-2 m-0">Nenhum bairro com esse nome.</p>}
                    </div>
                  </div>
                )}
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
