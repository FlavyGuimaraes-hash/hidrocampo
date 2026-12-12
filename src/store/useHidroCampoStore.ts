import { useEffect, useState } from 'react';
import { EQUACAO_CLOROFILA_PADRAO } from '../core/clorofila';
import { CONFIGURACAO_CONAMA_PADRAO } from '../core/conama';
import { COLETAS_SEED, PONTOS_SEED } from '../data/seed';
import { EstadoRepositorio, dataRepository } from '../services/dataRepository';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PontoMonitoramento,
} from '../types/hidrocampo';

export function useHidroCampoStore() {
  const [estado, setEstado] = useState<EstadoRepositorio>(() =>
    dataRepository.carregarEstado(),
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

  const alternarTema = () =>
    setEstado((prev) => ({ ...prev, temaEscuro: !prev.temaEscuro }));

  const salvarPonto = (ponto: PontoMonitoramento) => {
    setEstado((prev) => {
      const existe = prev.pontos.some((p) => p.id === ponto.id);
      return {
        ...prev,
        pontos: existe
          ? prev.pontos.map((p) => (p.id === ponto.id ? ponto : p))
          : [...prev.pontos, ponto],
      };
    });
  };

  const removerPonto = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      pontos: prev.pontos.filter((p) => p.id !== id),
      coletas: prev.coletas.filter((c) => c.ponto_id !== id),
    }));
  };

  const salvarColeta = (coleta: ColetaCampo) => {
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
  };

  const removerColeta = (id: string) => {
    setEstado((prev) => ({
      ...prev,
      coletas: prev.coletas.filter((c) => c.id !== id),
    }));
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
