import { EQUACAO_CLOROFILA_PADRAO } from '../core/clorofila';
import { CONFIGURACAO_CONAMA_PADRAO } from '../core/conama';
import { formatarDataCurtaPtBr } from '../core/formatters';
import { COLETAS_SEED, PONTOS_SEED } from '../data/seed';
import { isSupabaseConfigurada, supabase } from '../lib/supabase';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  MareTipo,
  PeriodoTipo,
  PontoMonitoramento,
  StatusColeta,
  TipoAgua,
} from '../types/hidrocampo';

export interface EstadoRepositorio {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  equacao: EquacaoClorofilaConfig;
  conama: ConfiguracaoConama;
  temaEscuro: boolean;
}

export type StatusSincronizacao =
  | 'sincronizado'
  | 'sincronizando'
  | 'offline_pendente'
  | 'offline'
  | 'local_sem_chave'
  | 'erro';

export type OperacaoSync =
  | { tipo: 'upsert_ponto'; ponto: PontoMonitoramento; criado_em: string }
  | { tipo: 'delete_ponto'; id: string; criado_em: string }
  | { tipo: 'upsert_coleta'; coleta: ColetaCampo; criado_em: string }
  | { tipo: 'delete_coleta'; id: string; criado_em: string };

interface MetadadosLocais {
  pontos: Record<string, { codigo?: string; classe_conama_id?: string }>;
  coletas: Record<string, { campanha_nome?: string; status?: StatusColeta }>;
}

export interface DataRepository {
  carregarEstado(): EstadoRepositorio;
  salvarEstado(estado: EstadoRepositorio): void;
}

const STORAGE_KEY = 'hidrocampo_estado_v1';
const META_KEY = 'hidrocampo_meta_v1';
const QUEUE_KEY = 'hidrocampo_sync_queue_v1';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(valor?: string | null): boolean {
  return Boolean(valor && UUID_REGEX.test(valor));
}

export function gerarUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function lerMetadados(): MetadadosLocais {
  try {
    const bruto = localStorage.getItem(META_KEY);
    if (bruto) {
      const parsed = JSON.parse(bruto) as Partial<MetadadosLocais>;
      return {
        pontos: parsed.pontos ?? {},
        coletas: parsed.coletas ?? {},
      };
    }
  } catch {
    // ignora
  }
  return { pontos: {}, coletas: {} };
}

function salvarMetadados(meta: MetadadosLocais) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // ignora
  }
}

export function registrarMetadadosPonto(ponto: PontoMonitoramento) {
  const meta = lerMetadados();
  meta.pontos[ponto.id] = {
    codigo: ponto.codigo,
    classe_conama_id: ponto.classe_conama_id,
  };
  salvarMetadados(meta);
}

export function registrarMetadadosColeta(coleta: ColetaCampo) {
  const meta = lerMetadados();
  meta.coletas[coleta.id] = {
    campanha_nome: coleta.campanha_nome,
    status: coleta.status,
  };
  salvarMetadados(meta);
}

export function carregarFilaSync(): OperacaoSync[] {
  try {
    const bruto = localStorage.getItem(QUEUE_KEY);
    if (bruto) {
      const parsed = JSON.parse(bruto);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignora
  }
  return [];
}

function salvarFilaSync(fila: OperacaoSync[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(fila));
  } catch {
    // ignora
  }
}

export function enfileirarOperacaoSync(op: OperacaoSync): OperacaoSync[] {
  const atual = carregarFilaSync();
  const filtrada = atual.filter((item) => {
    if (
      (op.tipo === 'upsert_ponto' || op.tipo === 'delete_ponto') &&
      (item.tipo === 'upsert_ponto' || item.tipo === 'delete_ponto')
    ) {
      const itemId = item.tipo === 'upsert_ponto' ? item.ponto.id : item.id;
      const opId = op.tipo === 'upsert_ponto' ? op.ponto.id : op.id;
      return itemId !== opId;
    }
    if (
      (op.tipo === 'upsert_coleta' || op.tipo === 'delete_coleta') &&
      (item.tipo === 'upsert_coleta' || item.tipo === 'delete_coleta')
    ) {
      const itemId = item.tipo === 'upsert_coleta' ? item.coleta.id : item.id;
      const opId = op.tipo === 'upsert_coleta' ? op.coleta.id : op.id;
      return itemId !== opId;
    }
    return true;
  });

  const novaFila = [...filtrada, op];
  salvarFilaSync(novaFila);
  return novaFila;
}

/**
 * Converte PontoMonitoramento para as colunas exatas do Supabase (sem user_id).
 */
function paraLinhaPontoSupabase(ponto: PontoMonitoramento, incluirId: boolean) {
  const base: Record<string, unknown> = {
    nome: ponto.nome,
    descricao: ponto.descricao ?? '',
    latitude: ponto.latitude,
    longitude: ponto.longitude,
    tipo_agua: ponto.tipo_agua,
  };
  if (incluirId && isUuid(ponto.id)) {
    base.id = ponto.id;
  }
  return base;
}

/**
 * Converte ColetaCampo para as colunas exatas do Supabase (sem user_id).
 */
function paraLinhaColetaSupabase(coleta: ColetaCampo, incluirId: boolean) {
  const base: Record<string, unknown> = {
    ponto_id: coleta.ponto_id,
    data_hora: coleta.data_hora,
    mare: coleta.mare,
    periodo: coleta.periodo,
    observacoes: coleta.observacoes ?? '',
    temperatura: coleta.temperatura_c,
    salinidade: coleta.salinidade_psu,
    ph: coleta.ph,
    oxigenio_dissolvido: coleta.oxigenio_dissolvido,
    saturacao_o2: coleta.saturacao_o2,
    condutividade: coleta.condutividade_us_cm,
    secchi: coleta.secchi_m,
    a630: coleta.a630,
    a645: coleta.a645,
    a665: coleta.a665,
    a750: coleta.a750,
    v1_ml: coleta.v1_ml,
    v2_l: coleta.v2_l,
    caminho_optico: coleta.caminho_optico,
    clorofila_a: coleta.clorofila_a,
    fotos: coleta.fotos_base64 ?? [],
  };
  if (incluirId && isUuid(coleta.id)) {
    base.id = coleta.id;
  }
  return base;
}

export function deLinhaPontoSupabase(
  row: Record<string, unknown>,
  indice: number,
  meta: MetadadosLocais,
): PontoMonitoramento {
  const id = String(row.id ?? '');
  const nome = String(row.nome ?? 'Ponto de monitoramento');
  const metaPonto = meta.pontos[id];
  const codigoFallback = `P${indice + 1}`;
  const tipo = row.tipo_agua;
  const tipoAgua: TipoAgua =
    tipo === 'doce' || tipo === 'salobra' || tipo === 'salina' ? tipo : 'doce';

  return {
    id,
    codigo: metaPonto?.codigo || codigoFallback,
    nome,
    descricao: typeof row.descricao === 'string' ? row.descricao : '',
    latitude: Number(row.latitude ?? 0),
    longitude: Number(row.longitude ?? 0),
    tipo_agua: tipoAgua,
    classe_conama_id: metaPonto?.classe_conama_id,
    criado_em:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  };
}

export function numeroOuNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function deLinhaColetaSupabase(
  row: Record<string, unknown>,
  meta: MetadadosLocais,
): ColetaCampo {
  const id = String(row.id ?? '');
  const dataHora =
    typeof row.data_hora === 'string' ? row.data_hora : new Date().toISOString();
  const metaColeta = meta.coletas[id];
  const mareRaw = row.mare;
  const mare: MareTipo =
    mareRaw === 'enchente' ||
    mareRaw === 'vazante' ||
    mareRaw === 'preamar' ||
    mareRaw === 'baixa_mar'
      ? mareRaw
      : 'vazante';
  const periodoRaw = row.periodo;
  const periodo: PeriodoTipo =
    periodoRaw === 'manha' || periodoRaw === 'tarde' || periodoRaw === 'noite'
      ? periodoRaw
      : 'manha';

  const fotosRaw = row.fotos;
  const fotos: string[] = Array.isArray(fotosRaw)
    ? fotosRaw.filter((f): f is string => typeof f === 'string')
    : [];

  return {
    id,
    ponto_id: String(row.ponto_id ?? ''),
    campanha_nome:
      metaColeta?.campanha_nome ?? `Campanha ${formatarDataCurtaPtBr(dataHora)}`,
    data_hora: dataHora,
    mare,
    periodo,
    status: metaColeta?.status ?? 'concluida',
    observacoes: typeof row.observacoes === 'string' ? row.observacoes : '',
    fotos_base64: fotos,
    temperatura_c: numeroOuNull(row.temperatura),
    salinidade_psu: numeroOuNull(row.salinidade),
    ph: numeroOuNull(row.ph),
    oxigenio_dissolvido: numeroOuNull(row.oxigenio_dissolvido),
    saturacao_o2: numeroOuNull(row.saturacao_o2),
    condutividade_us_cm: numeroOuNull(row.condutividade),
    secchi_m: numeroOuNull(row.secchi),
    a630: numeroOuNull(row.a630),
    a645: numeroOuNull(row.a645),
    a665: numeroOuNull(row.a665),
    a750: numeroOuNull(row.a750),
    v1_ml: numeroOuNull(row.v1_ml),
    v2_l: numeroOuNull(row.v2_l),
    caminho_optico: numeroOuNull(row.caminho_optico),
    clorofila_a: numeroOuNull(row.clorofila_a),
    atualizado_em:
      typeof row.updated_at === 'string'
        ? row.updated_at
        : typeof row.created_at === 'string'
          ? row.created_at
          : dataHora,
  };
}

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

export class SupabaseSyncService {
  async enviarPonto(ponto: PontoMonitoramento): Promise<PontoMonitoramento> {
    registrarMetadadosPonto(ponto);
    if (!isSupabaseConfigurada() || !supabase) {
      throw new Error('Supabase não configurado');
    }

    const payload = paraLinhaPontoSupabase(ponto, isUuid(ponto.id));
    const query = isUuid(ponto.id)
      ? supabase.from('pontos').upsert(payload, { onConflict: 'id' }).select('*').single()
      : supabase.from('pontos').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      throw new Error(error?.message || 'Falha ao salvar ponto no Supabase');
    }

    const salvoId = String(data.id);
    const atualizado: PontoMonitoramento = { ...ponto, id: salvoId };
    registrarMetadadosPonto(atualizado);
    return atualizado;
  }

  async removerPonto(id: string): Promise<void> {
    if (!isSupabaseConfigurada() || !supabase) {
      throw new Error('Supabase não configurado');
    }
    if (!isUuid(id)) return;

    const { error: errColetasDel } = await supabase
      .from('coletas')
      .delete()
      .eq('ponto_id', id);
    if (errColetasDel) {
      throw new Error(errColetasDel.message);
    }
    const { error } = await supabase.from('pontos').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
  }

  async enviarColeta(coleta: ColetaCampo): Promise<ColetaCampo> {
    registrarMetadadosColeta(coleta);
    if (!isSupabaseConfigurada() || !supabase) {
      throw new Error('Supabase não configurado');
    }

    const payload = paraLinhaColetaSupabase(coleta, isUuid(coleta.id));
    const query = isUuid(coleta.id)
      ? supabase.from('coletas').upsert(payload, { onConflict: 'id' }).select('*').single()
      : supabase.from('coletas').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      throw new Error(error?.message || 'Falha ao salvar coleta no Supabase');
    }

    const salvoId = String(data.id);
    const atualizada: ColetaCampo = { ...coleta, id: salvoId };
    registrarMetadadosColeta(atualizada);
    return atualizada;
  }

  async removerColeta(id: string): Promise<void> {
    if (!isSupabaseConfigurada() || !supabase) {
      throw new Error('Supabase não configurado');
    }
    if (!isUuid(id)) return;

    const { error } = await supabase.from('coletas').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
  }

  async sincronizarFilaPendente(): Promise<{
    restantes: number;
    mapaIdsPontos: Record<string, string>;
  }> {
    const fila = carregarFilaSync();
    if (fila.length === 0) {
      return { restantes: 0, mapaIdsPontos: {} };
    }

    const mapaIdsPontos: Record<string, string> = {};
    const restantes: OperacaoSync[] = [];

    // 1. Pontos primeiro para garantir integridade da FK ponto_id nas coletas
    for (const op of fila) {
      if (op.tipo === 'upsert_ponto') {
        try {
          const salvo = await this.enviarPonto(op.ponto);
          if (salvo.id !== op.ponto.id) {
            mapaIdsPontos[op.ponto.id] = salvo.id;
          }
        } catch {
          restantes.push(op);
        }
      }
    }

    // 2. Coletas (inserção/atualização)
    for (const op of fila) {
      if (op.tipo === 'upsert_coleta') {
        try {
          const pontoIdFinal = mapaIdsPontos[op.coleta.ponto_id] ?? op.coleta.ponto_id;
          await this.enviarColeta({ ...op.coleta, ponto_id: pontoIdFinal });
        } catch {
          restantes.push(op);
        }
      }
    }

    // 3. Remoções
    for (const op of fila) {
      if (op.tipo === 'delete_coleta') {
        try {
          await this.removerColeta(op.id);
        } catch {
          restantes.push(op);
        }
      } else if (op.tipo === 'delete_ponto') {
        try {
          await this.removerPonto(op.id);
        } catch {
          restantes.push(op);
        }
      }
    }

    salvarFilaSync(restantes);
    return { restantes: restantes.length, mapaIdsPontos };
  }

  async carregarOuInicializarRemoto(userId: string): Promise<{
    pontos: PontoMonitoramento[];
    coletas: ColetaCampo[];
  }> {
    if (!isSupabaseConfigurada() || !supabase) {
      throw new Error('Supabase não configurado');
    }

    await this.sincronizarFilaPendente();

    const { data: pontosRows, error: errPontos } = await supabase
      .from('pontos')
      .select('*');

    if (errPontos) {
      throw new Error(errPontos.message);
    }

    const { data: coletasRows, error: errColetas } = await supabase
      .from('coletas')
      .select('*')
      .order('data_hora', { ascending: false });

    if (errColetas) {
      throw new Error(errColetas.message);
    }

    const seedFlagKey = `hidrocampo_seeded_${userId}`;
    const jaInicializou = localStorage.getItem(seedFlagKey) === '1';

    if ((!pontosRows || pontosRows.length === 0) && !jaInicializou) {
      localStorage.setItem(seedFlagKey, '1');
      const mapaSeedIds: Record<string, string> = {};
      const pontosCriados: PontoMonitoramento[] = [];

      for (const pSeed of PONTOS_SEED) {
        try {
          const criado = await this.enviarPonto(pSeed);
          mapaSeedIds[pSeed.id] = criado.id;
          pontosCriados.push(criado);
        } catch {
          // ignora se não for possível semear agora
        }
      }

      const coletasCriadas: ColetaCampo[] = [];
      for (const cSeed of COLETAS_SEED) {
        const pontoDestinoId = mapaSeedIds[cSeed.ponto_id];
        if (!pontoDestinoId) continue;
        try {
          const criada = await this.enviarColeta({
            ...cSeed,
            ponto_id: pontoDestinoId,
          });
          coletasCriadas.push(criada);
        } catch {
          // ignora
        }
      }

      if (pontosCriados.length > 0) {
        return {
          pontos: pontosCriados,
          coletas: coletasCriadas,
        };
      }
    }

    localStorage.setItem(seedFlagKey, '1');
    const meta = lerMetadados();
    const pontosMapeados = (pontosRows ?? []).map((row, idx) =>
      deLinhaPontoSupabase(row as Record<string, unknown>, idx, meta),
    );
    const coletasMapeadas = (coletasRows ?? []).map((row) =>
      deLinhaColetaSupabase(row as Record<string, unknown>, meta),
    );

    return {
      pontos: pontosMapeados,
      coletas: coletasMapeadas,
    };
  }
}

export const dataRepository: DataRepository = new LocalDataRepository();
export const supabaseSyncService = new SupabaseSyncService();
