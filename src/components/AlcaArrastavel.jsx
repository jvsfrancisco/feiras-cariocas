import useArrasto from '../hooks/useArrasto';

// Alça da folha. O botão X e o Esc continuam valendo.
export default function AlcaArrastavel({ onFechar, className }) {
  const arrasto = useArrasto(onFechar);
  return (
    <div aria-hidden="true" className={`shrink-0 touch-none ${className}`} {...arrasto}>
      <span className="sheet-handle block w-12 h-[5px] rounded-lg bg-[#CCBDA9] mx-auto" />
    </div>
  );
}
