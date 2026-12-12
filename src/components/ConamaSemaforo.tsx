import { AlertTriangle, CheckCircle2, MinusCircle } from 'lucide-react';
import { rotuloSemaforo } from '../core/conama';
import { SemaforoConama } from '../types/hidrocampo';

interface ConamaSemaforoProps {
  status: SemaforoConama;
  compacto?: boolean;
  rotuloCustomizado?: string;
}

export function ConamaSemaforo({
  status,
  compacto = false,
  rotuloCustomizado,
}: ConamaSemaforoProps) {
  const texto = rotuloCustomizado ?? rotuloSemaforo(status);

  if (status === 'atende') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap ${
          compacto ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
        <span>{texto}</span>
      </span>
    );
  }

  if (status === 'nao_atende') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/12 font-semibold text-red-700 dark:text-red-300 whitespace-nowrap ${
          compacto ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" aria-hidden="true" />
        <span>{texto}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-400/35 bg-slate-400/12 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap ${
        compacto ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <MinusCircle className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
      <span>{texto}</span>
    </span>
  );
}
