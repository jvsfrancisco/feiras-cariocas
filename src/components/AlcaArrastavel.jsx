import { useRef } from 'react';

// Alça da folha: arrastar para baixo fecha. Mexe em `translate` porque o `transform`
// da folha pertence à animação de entrada. O botão X e o Esc continuam valendo.
export default function AlcaArrastavel({ onFechar, className }) {
  const inicioRef = useRef(null);
  const mover = (e, y) => { e.currentTarget.parentElement.style.translate = y ? `0 ${y}px` : ''; };

  return (
    <div
      aria-hidden="true"
      className={`shrink-0 touch-none ${className}`}
      onPointerDown={(e) => {
        inicioRef.current = e.clientY;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ }
      }}
      onPointerMove={(e) => { if (inicioRef.current !== null) mover(e, Math.max(0, e.clientY - inicioRef.current)); }}
      onPointerUp={(e) => {
        if (inicioRef.current === null) return;
        const dy = e.clientY - inicioRef.current;
        inicioRef.current = null;
        mover(e, 0);
        if (dy > 80) onFechar();
      }}
      onPointerCancel={(e) => { inicioRef.current = null; mover(e, 0); }}
    >
      <span className="sheet-handle block w-12 h-[5px] rounded-lg bg-[#CCBDA9] mx-auto" />
    </div>
  );
}
