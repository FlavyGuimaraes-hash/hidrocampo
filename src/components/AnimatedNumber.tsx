import { useEffect, useState } from 'react';
import { formatarNumeroPtBr } from '../core/formatters';

interface AnimatedNumberProps {
  valor: number | null | undefined;
  casasDecimais?: number;
  className?: string;
}

export function AnimatedNumber({
  valor,
  casasDecimais = 2,
  className = '',
}: AnimatedNumberProps) {
  const [exibido, setExibido] = useState<number>(valor ?? 0);

  useEffect(() => {
    if (valor === null || valor === undefined || Number.isNaN(valor)) return;

    const reduzMovimento =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduzMovimento) {
      setExibido(valor);
      return;
    }

    const inicio = exibido;
    const delta = valor - inicio;
    if (Math.abs(delta) < 0.0001) {
      setExibido(valor);
      return;
    }

    const duracao = 220;
    const t0 = performance.now();
    let raf = 0;

    const tick = (agora: number) => {
      const p = Math.min(1, (agora - t0) / duracao);
      const eased = 1 - Math.pow(1 - p, 3);
      setExibido(inicio + delta * eased);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setExibido(valor);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [valor]);

  if (valor === null || valor === undefined || Number.isNaN(valor)) {
    return <span className={`font-mono-num ${className}`}>—</span>;
  }

  return (
    <span className={`font-mono-num ${className}`}>
      {formatarNumeroPtBr(exibido, casasDecimais)}
    </span>
  );
}
