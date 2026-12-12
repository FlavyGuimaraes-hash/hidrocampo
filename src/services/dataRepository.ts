import { EQUACAO_CLOROFILA_PADRAO } from '../core/clorofila';
import { CONFIGURACAO_CONAMA_PADRAO } from '../core/conama';
import { COLETAS_SEED, PONTOS_SEED } from '../data/seed';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PontoMonitoramento,
} from '../types/hidrocampo';

export interface EstadoRepositorio {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  equacao: EquacaoClorofilaConfig;
  conama: ConfiguracaoConama;
  temaEscuro: boolean;
}

/**
 * Interface única de persistência de dados do HidroCampo.
 * Preparada para trocar LocalDataRepository por SupabaseDataRepository
 * mantendo os mesmos campos snake_case das tabelas Postgres.
 */
export interface DataRepository {
  carregarEstado(): EstadoRepositorio;
  salvarEstado(estado: EstadoRepositorio): void;
}

const STORAGE_KEY = 'hidrocampo_estado_v1';

export class LocalDataRepository implements DataRepository {
  carregarEstado(): EstadoRepositorio {
    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      if (bruto) {
        const parsed = JSON.parse(bruto) as Partial<EstadoRepositorio>;
        return {
          pontos:
            Array.isArray(parsed.pontos) && parsed.pontos.length > 0
              ? parsed.pontos
              : PONTOS_SEED,
          coletas: Array.isArray(parsed.coletas) ? parsed.coletas : COLETAS_SEED,
          equacao: parsed.equacao ?? EQUACAO_CLOROFILA_PADRAO,
          conama: parsed.conama ?? CONFIGURACAO_CONAMA_PADRAO,
          temaEscuro: parsed.temaEscuro ?? true,
        };
      }
    } catch {
      // Fallback para seed em caso de armazenamento corrompido
    }
    return {
      pontos: PONTOS_SEED,
      coletas: COLETAS_SEED,
      equacao: EQUACAO_CLOROFILA_PADRAO,
      conama: CONFIGURACAO_CONAMA_PADRAO,
      temaEscuro: true,
    };
  }

  salvarEstado(estado: EstadoRepositorio): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    } catch {
      // Ignora erro de cota em navegação privada
    }
  }
}

export const dataRepository: DataRepository = new LocalDataRepository();
