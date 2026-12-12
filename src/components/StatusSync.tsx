import { Database, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface StatusSyncProps {
  compacto?: boolean;
}

export function StatusSync({ compacto = false }: StatusSyncProps) {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        online
          ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
          : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      }`}
      title="Dados salvos localmente no dispositivo (modo offline pronto)"
    >
      <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {!compacto && (
        <span className="whitespace-nowrap">
          {online ? 'Salvo local · Rede ativa' : 'Offline · Salvo local'}
        </span>
      )}
      {online ? (
        <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
    </div>
  );
}
