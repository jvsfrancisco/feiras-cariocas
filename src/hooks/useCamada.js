import { useEffect, useRef } from 'react';
import { criarCamadas } from '../utils/camadas';

let abrir = null;

// Enquanto `aberta`, o botão voltar chama `fechar` em vez de sair da página.
export default function useCamada(aberta, fechar) {
  const fecharRef = useRef(fechar);
  useEffect(() => { fecharRef.current = fechar; });
  useEffect(() => {
    if (!aberta) return undefined;
    abrir ??= criarCamadas(window);
    return abrir(() => fecharRef.current?.());
  }, [aberta]);
}
