import { useRef } from 'react';

// Arrastar a alça ou o cabeçalho para baixo fecha a folha marcada com `data-folha`.
// Mexe em `translate` porque o `transform` da folha pertence à animação de entrada.
// Só assume o ponteiro depois de um movimento vertical, para não engolir toques.
export default function useArrasto(onFechar) {
  const inicio = useRef(null);

  const terminar = (e, fechar) => {
    const atual = inicio.current;
    if (!atual) return;
    inicio.current = null;
    if (!atual.arrastando) return;
    atual.folha.style.translate = '';
    if (fechar && e.clientY - atual.y > 80) onFechar();
  };

  return {
    onPointerDown: (e) => {
      const folha = e.currentTarget.closest('[data-folha]');
      if (!folha || e.target.closest('button, a, input')) return;
      inicio.current = { x: e.clientX, y: e.clientY, folha, arrastando: false };
    },
    onPointerMove: (e) => {
      const atual = inicio.current;
      if (!atual) return;
      const dy = e.clientY - atual.y;
      if (!atual.arrastando) {
        if (dy < 8 || dy < Math.abs(e.clientX - atual.x)) return;
        atual.arrastando = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
      }
      atual.folha.style.translate = `0 ${Math.max(0, dy)}px`;
    },
    onPointerUp: (e) => terminar(e, true),
    onPointerCancel: (e) => terminar(e, false),
  };
}
