import { Cloud, CloudOff, Database, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isSupabaseConfigurada } from '../lib/supabase';
import { StatusSincronizacao } from '../services/dataRepository';

interface StatusSyncProps {
  compacto?: boolean;
  status?: StatusSincronizacao;
  pendencias?: number;
  onSincronizar?: () => void;
}

export function StatusSync({
  compacto = false,
  status,
  pendencias = 0,
  onSincronizar,
}: StatusSyncProps) {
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

  const supabaseAtivo = isSupabaseConfigurada();
  const statusEfetivo: StatusSincronizacao =
    status ??
    (!supabaseAtivo
      ? 'local_sem_chave'
      : !online
        ? pendencias > 0
          ? 'offline_pendente'
          : 'offline'
        : 'sincronizado');

  let texto = 'Sincronizado · Supabase';
  let estilo =
    'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  let IconePrincipal = Cloud;

  if (statusEfetivo === 'sincronizando') {
    texto = 'Sincronizando Supabase...';
    estilo = 'border-cyan-500/35 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300';
    IconePrincipal = RefreshCw;
  } else if (statusEfetivo === 'offline_pendente') {
    texto = `Offline · Reserva local (${pendencias} pendente${pendencias > 1 ? 's' : ''})`;
    estilo = 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300';
    IconePrincipal = CloudOff;
  } else if (statusEfetivo === 'offline' || !online) {
    texto = 'Offline · Reserva local';
    estilo = 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300';
    IconePrincipal = CloudOff;
  } else if (statusEfetivo === 'local_sem_chave') {
    texto = online ? 'Reserva local · Aguardando chave Supabase' : 'Offline · Reserva local';
    estilo = 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300';
    IconePrincipal = Database;
  } else if (statusEfetivo === 'erro') {
    texto = 'Erro ao sincronizar · Reserva local ativa';
    estilo = 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300';
    IconePrincipal = CloudOff;
  }

  const podeClicar = Boolean(onSincronizar && online && supabaseAtivo);

  const conteudo = (
    <>
      <IconePrincipal
        className={`h-3.5 w-3.5 shrink-0 ${
          statusEfetivo === 'sincronizando' ? 'animate-spin' : ''
        }`}
        aria-hidden="true"
      />
      {!compacto && <span className="whitespace-nowrap">{texto}</span>}
      {online ? (
        <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
    </>
  );

  if (podeClicar) {
    return (
      <button
        type="button"
        onClick={onSincronizar}
        title={`${texto} — Clique para sincronizar agora`}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-90 ${estilo}`}
      >
        {conteudo}
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${estilo}`}
      title={texto}
    >
      {conteudo}
    </div>
  );
}
