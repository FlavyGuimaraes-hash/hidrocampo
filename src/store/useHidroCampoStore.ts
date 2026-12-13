import { useCallback, useEffect, useState } from 'react';
import { EQUACAO_CLOROFILA_PADRAO } from '../core/clorofila';
import { CONFIGURACAO_CONAMA_PADRAO } from '../core/conama';
import { COLETAS_SEED, PONTOS_SEED } from '../data/seed';
import { isSupabaseConfigurada } from '../lib/supabase';
import { AuthUser } from '../services/authRepository';
import {
  EstadoRepositorio,
  StatusSincronizacao,
  carregarFilaSync,
  dataRepository,
  enfileirarOperacaoSync,
  registrarMetadadosColeta,
  registrarMetadadosPonto,
  supabaseSyncService,
} from '../services/dataRepository';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PontoMonitoramento,
} from '../types/hidrocampo';

export function useHidroCampoStore(usuario: AuthUser | null) {
  const [estado, setEstado] = useState<EstadoRepositorio>(() =>
    dataRepository.carregarEstado(),
  );
  const [statusSync, setStatusSync] = useState<StatusSincronizacao>(() => {
    if (!isSupabaseConfigurada()) return 'local_sem_chave';
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return carregarFilaSync().length > 0 ? 'offline_pendente' : 'offline';
    }
    return 'sincronizado';
  });
  const [pendenciasSync, setPendenciasSync] = useState<number>(
    () => carregarFilaSync().length,
  );

  useEffect(() => {
    dataRepository.salvarEstado(estado);
  }, [estado]);

  useEffect(() => {
    const root = document.documentElement;
    if (estado.temaEscuro) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [estado.temaEscuro]);

  const usuarioSupabaseAtivo =
    Boolean(usuario && usuario.modo === 'supabase' && isSupabaseConfigurada());

  const sincronizarComSupabase = useCallback(async () => {
    if (!usuarioSupabaseAtivo || !usuario) {
      setStatusSync(
        !isSupabaseConfigurada()
          ? 'local_sem_chave'
          : typeof navigator !== 'undefined' && !navigator.onLine
            ? 'offline'
            : 'sincronizado',
      );
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const qtd = carregarFilaSync().length;
      setPendenciasSync(qtd);
      setStatusSync(qtd > 0 ? 'offline_pendente' : 'offline');
      return;
    }

    setStatusSync('sincronizando');
    try {
      const { pontos, coletas } =
        await supabaseSyncService.carregarOuInicializarRemoto(usuario.id);
      setEstado((prev) => ({
        ...prev,
        pontos,
        coletas,
      }));
      const restantes = carregarFilaSync().length;
      setPendenciasSync(restantes);
      setStatusSync(restantes > 0 ? 'offline_pendente' : 'sincronizado');
    } catch {
      const restantes = carregarFilaSync().length;
      setPendenciasSync(restantes);
      setStatusSync(restantes > 0 ? 'offline_pendente' : 'erro');
    }
  }, [usuario, usuarioSupabaseAtivo]);

  useEffect(() => {
    if (usuarioSupabaseAtivo) {
      void sincronizarComSupabase();
    } else if (!isSupabaseConfigurada()) {
      setStatusSync('local_sem_chave');
    }
  }, [usuarioSupabaseAtivo, sincronizarComSupabase]);

  useEffect(() => {
    const aoFicarOnline = () => {
      if (usuarioSupabaseAtivo) {
        void sincronizarComSupabase();
      } else {
        setStatusSync(isSupabaseConfigurada() ? 'sincronizado' : 'local_sem_chave');
      }
    };
    const aoFicarOffline = () => {
      const qtd = carregarFilaSync().length;
      setPendenciasSync(qtd);
      setStatusSync(qtd > 0 ? 'offline_pendente' : 'offline');
    };

    window.addEventListener('online', aoFicarOnline);
    window.addEventListener('offline', aoFicarOffline);
    return () => {
      window.removeEventListener('online', aoFicarOnline);
      window.removeEventListener('offline', aoFicarOffline);
    };
  }, [usuarioSupabaseAtivo, sincronizarComSupabase]);

  const alternarTema = () =>
    setEstado((prev) => ({ ...prev, temaEscuro: !prev.temaEscuro }));

  const salvarPonto = (ponto: PontoMonitoramento) => {
    registrarMetadadosPonto(ponto);
    setEstado((prev) => {
      const existe = prev.pontos.some((p) => p.id === ponto.id);
      return {
        ...prev,
        pontos: existe
          ? prev.pontos.map((p) => (p.id === ponto.id ? ponto : p))
          : [...prev.pontos, ponto],
      };
    });

    if (!usuarioSupabaseAtivo) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const fila = enfileirarOperacaoSync({
        tipo: 'upsert_ponto',
        ponto,
        criado_em: new Date().toISOString(),
      });
      setPendenciasSync(fila.length);
      setStatusSync('offline_pendente');
      return;
    }

    setStatusSync('sincronizando');
    supabaseSyncService
      .enviarPonto(ponto)
      .then((pontoSalvo) => {
        if (pontoSalvo.id !== ponto.id) {
          setEstado((prev) => ({
            ...prev,
            pontos: prev.pontos.map((p) => (p.id === ponto.id ? pontoSalvo : p)),
            coletas: prev.coletas.map((c) =>
              c.ponto_id === ponto.id ? { ...c, ponto_id: pontoSalvo.id } : c,
            ),
          }));
        }
        setStatusSync(
          carregarFilaSync().length > 0 ? 'offline_pendente' : 'sincronizado',
        );
      })
      .catch(() => {
        const fila = enfileirarOperacaoSync({
          tipo: 'upsert_ponto',
          ponto,
          criado_em: new Date().toISOString(),
        });
        setPendenciasSync(fila.length);
        setStatusSync('offline_pendente');
      });
  };

  const removerPonto = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      pontos: prev.pontos.filter((p) => p.id !== id),
      coletas: prev.coletas.filter((c) => c.ponto_id !== id),
    }));

    if (!usuarioSupabaseAtivo) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const fila = enfileirarOperacaoSync({
        tipo: 'delete_ponto',
        id,
        criado_em: new Date().toISOString(),
      });
      setPendenciasSync(fila.length);
      setStatusSync('offline_pendente');
      return;
    }

    setStatusSync('sincronizando');
    supabaseSyncService
      .removerPonto(id)
      .then(() => {
        setStatusSync(
          carregarFilaSync().length > 0 ? 'offline_pendente' : 'sincronizado',
        );
      })
      .catch(() => {
        const fila = enfileirarOperacaoSync({
          tipo: 'delete_ponto',
          id,
          criado_em: new Date().toISOString(),
        });
        setPendenciasSync(fila.length);
        setStatusSync('offline_pendente');
      });
  };

  const salvarColeta = (coleta: ColetaCampo) => {
    registrarMetadadosColeta(coleta);
    setEstado((prev) => {
      const existe = prev.coletas.some((c) => c.id === coleta.id);
      const atualizadas = existe
        ? prev.coletas.map((c) => (c.id === coleta.id ? coleta : c))
        : [coleta, ...prev.coletas];
      atualizadas.sort(
        (a, b) => new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime(),
      );
      return { ...prev, coletas: atualizadas };
    });

    if (!usuarioSupabaseAtivo) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const fila = enfileirarOperacaoSync({
        tipo: 'upsert_coleta',
        coleta,
        criado_em: new Date().toISOString(),
      });
      setPendenciasSync(fila.length);
      setStatusSync('offline_pendente');
      return;
    }

    setStatusSync('sincronizando');
    supabaseSyncService
      .enviarColeta(coleta)
      .then((coletaSalva) => {
        if (coletaSalva.id !== coleta.id) {
          setEstado((prev) => ({
            ...prev,
            coletas: prev.coletas.map((c) => (c.id === coleta.id ? coletaSalva : c)),
          }));
        }
        setStatusSync(
          carregarFilaSync().length > 0 ? 'offline_pendente' : 'sincronizado',
        );
      })
      .catch(() => {
        const fila = enfileirarOperacaoSync({
          tipo: 'upsert_coleta',
          coleta,
          criado_em: new Date().toISOString(),
        });
        setPendenciasSync(fila.length);
        setStatusSync('offline_pendente');
      });
  };

  const removerColeta = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      coletas: prev.coletas.filter((c) => c.id !== id),
    }));

    if (!usuarioSupabaseAtivo) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const fila = enfileirarOperacaoSync({
        tipo: 'delete_coleta',
        id,
        criado_em: new Date().toISOString(),
      });
      setPendenciasSync(fila.length);
      setStatusSync('offline_pendente');
      return;
    }

    setStatusSync('sincronizando');
    supabaseSyncService
      .removerColeta(id)
      .then(() => {
        setStatusSync(
          carregarFilaSync().length > 0 ? 'offline_pendente' : 'sincronizado',
        );
      })
      .catch(() => {
        const fila = enfileirarOperacaoSync({
          tipo: 'delete_coleta',
          id,
          criado_em: new Date().toISOString(),
        });
        setPendenciasSync(fila.length);
        setStatusSync('offline_pendente');
      });
  };

  const atualizarEquacao = (equacao: EquacaoClorofilaConfig) => {
    setEstado((prev) => ({ ...prev, equacao }));
  };

  const atualizarConama = (conama: ConfiguracaoConama) => {
    setEstado((prev) => ({ ...prev, conama }));
  };

  const importarBackup = (jsonTexto: string): { ok: boolean; mensagem: string } => {
    try {
      const dados = JSON.parse(jsonTexto);
      if (!Array.isArray(dados.pontos) || !Array.isArray(dados.coletas)) {
        return {
          ok: false,
          mensagem: 'Arquivo JSON inválido: listas de pontos ou coletas ausentes.',
        };
      }
      setEstado((prev) => ({
        ...prev,
        pontos: dados.pontos,
        coletas: dados.coletas,
        equacao: dados.equacao ?? prev.equacao,
        conama: dados.conama ?? prev.conama,
      }));
      return {
        ok: true,
        mensagem: `Backup restaurado: ${dados.pontos.length} pontos e ${dados.coletas.length} coletas.`,
      };
    } catch {
      return { ok: false, mensagem: 'Não foi possível ler o arquivo JSON selecionado.' };
    }
  };

  const restaurarSeed = () => {
    setEstado((prev) => ({
      ...prev,
      pontos: PONTOS_SEED,
      coletas: COLETAS_SEED,
      equacao: EQUACAO_CLOROFILA_PADRAO,
      conama: CONFIGURACAO_CONAMA_PADRAO,
    }));
  };

  return {
    ...estado,
    statusSync,
    pendenciasSync,
    sincronizarComSupabase,
    alternarTema,
    salvarPonto,
    removerPonto,
    salvarColeta,
    removerColeta,
    atualizarEquacao,
    atualizarConama,
    importarBackup,
    restaurarSeed,
  };
}
