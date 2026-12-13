import { isSupabaseConfigurada, supabase } from '../lib/supabase';
import { ColetaCampo, PontoMonitoramento, TipoAgua } from '../types/hidrocampo';
import { AuthUser } from './authRepository';
import {
  deLinhaColetaSupabase,
  deLinhaPontoSupabase,
  lerMetadados,
  numeroOuNull,
} from './dataRepository';

export interface ResumoPontoView {
  ponto_id: string;
  codigo: string;
  nome: string;
  tipo_agua: TipoAgua;
  classe_conama_id?: string;
  total_coletas: number;
  od_medio: number | null;
  clorofila_media: number | null;
  ph_medio: number | null;
  salinidade_media: number | null;
  ultima_coleta: string | null;
  user_id?: string;
}

export interface PerfilUsuario {
  id: string;
  nome: string;
  email: string;
  papel: 'pesquisador' | 'administrador' | 'coordenador';
  criado_em: string;
}

export interface DadosPainelControle {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  resumoPontos: ResumoPontoView[];
  usuarios: PerfilUsuario[];
  origem: 'supabase' | 'local';
  aviso?: string;
}

function normalizarPapel(valor: unknown): 'pesquisador' | 'administrador' | 'coordenador' {
  const txt = String(valor ?? '').toLowerCase();
  if (txt === 'administrador' || txt === 'admin') return 'administrador';
  if (txt === 'coordenador') return 'coordenador';
  return 'pesquisador';
}

function normalizarTipoAgua(valor: unknown, fallback: TipoAgua = 'doce'): TipoAgua {
  if (valor === 'doce' || valor === 'salobra' || valor === 'salina') return valor;
  return fallback;
}

export function montarResumoLocal(
  pontos: PontoMonitoramento[],
  coletas: ColetaCampo[],
): ResumoPontoView[] {
  return pontos.map((p) => {
    const doPonto = coletas.filter((c) => c.ponto_id === p.id);
    const ods = doPonto
      .map((c) => c.oxigenio_dissolvido)
      .filter((v): v is number => v !== null && v !== undefined);
    const cls = doPonto
      .map((c) => c.clorofila_a)
      .filter((v): v is number => v !== null && v !== undefined);
    const phs = doPonto
      .map((c) => c.ph)
      .filter((v): v is number => v !== null && v !== undefined);
    const sals = doPonto
      .map((c) => c.salinidade_psu)
      .filter((v): v is number => v !== null && v !== undefined);

    const media = (arr: number[]) =>
      arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

    const ordenadas = [...doPonto].sort(
      (a, b) => new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime(),
    );

    return {
      ponto_id: p.id,
      codigo: p.codigo,
      nome: p.nome,
      tipo_agua: p.tipo_agua,
      classe_conama_id: p.classe_conama_id,
      total_coletas: doPonto.length,
      od_medio: media(ods),
      clorofila_media: media(cls),
      ph_medio: media(phs),
      salinidade_media: media(sals),
      ultima_coleta: ordenadas[0]?.data_hora ?? null,
    };
  });
}

function mapearResumoPontoView(
  row: Record<string, unknown>,
  indice: number,
  mapaPontos: Map<string, PontoMonitoramento>,
): ResumoPontoView {
  const pontoId = String(row.ponto_id ?? row.id ?? '');
  const ponto = mapaPontos.get(pontoId);

  const ultimaRaw =
    row.ultima_coleta ?? row.ultima_data_hora ?? row.data_ultima_coleta ?? null;

  return {
    ponto_id: pontoId,
    codigo:
      (typeof row.codigo === 'string' && row.codigo.trim()) ||
      ponto?.codigo ||
      `P${indice + 1}`,
    nome:
      (typeof row.nome === 'string' && row.nome.trim()) ||
      (typeof row.ponto_nome === 'string' && row.ponto_nome.trim()) ||
      ponto?.nome ||
      'Ponto sem nome',
    tipo_agua: normalizarTipoAgua(row.tipo_agua, ponto?.tipo_agua ?? 'doce'),
    classe_conama_id: ponto?.classe_conama_id,
    total_coletas:
      numeroOuNull(
        row.total_coletas ?? row.qtd_coletas ?? row.contagem_coletas ?? row.coletas_count,
      ) ?? 0,
    od_medio: numeroOuNull(
      row.od_medio ??
        row.media_od ??
        row.oxigenio_dissolvido_medio ??
        row.avg_od ??
        row.od_avg,
    ),
    clorofila_media: numeroOuNull(
      row.clorofila_media ??
        row.clorofila_a_media ??
        row.media_clorofila ??
        row.avg_clorofila_a ??
        row.clorofila_avg,
    ),
    ph_medio: numeroOuNull(row.ph_medio ?? row.media_ph ?? row.avg_ph),
    salinidade_media: numeroOuNull(
      row.salinidade_media ?? row.media_salinidade ?? row.avg_salinidade,
    ),
    ultima_coleta: typeof ultimaRaw === 'string' ? ultimaRaw : null,
    user_id: typeof row.user_id === 'string' ? row.user_id : undefined,
  };
}

export async function carregarDadosPainelControle(
  usuario: AuthUser,
  fallbackLocal: { pontos: PontoMonitoramento[]; coletas: ColetaCampo[] },
): Promise<DadosPainelControle> {
  const isAdmin = usuario.papel === 'administrador';
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (!isSupabaseConfigurada() || !supabase || usuario.modo !== 'supabase' || !online) {
    return {
      pontos: fallbackLocal.pontos,
      coletas: fallbackLocal.coletas,
      resumoPontos: montarResumoLocal(fallbackLocal.pontos, fallbackLocal.coletas),
      usuarios: isAdmin
        ? [
            {
              id: usuario.id,
              nome: usuario.nome,
              email: usuario.email,
              papel: usuario.papel,
              criado_em: usuario.criado_em,
            },
          ]
        : [],
      origem: 'local',
      aviso: !online
        ? 'Sem internet: exibindo dados da reserva local.'
        : 'Modo reserva local ativo.',
    };
  }

  const meta = lerMetadados();

  // 1. Pontos
  const { data: pontosRaw, error: errPontos } = await supabase
    .from('pontos')
    .select('*');

  if (errPontos) {
    throw new Error(`Erro ao consultar pontos: ${errPontos.message}`);
  }

  const pontosFiltrados = (pontosRaw ?? []).filter((row) => {
    if (isAdmin) return true;
    const uid = (row as Record<string, unknown>).user_id;
    return !uid || uid === usuario.id;
  });

  const pontos = pontosFiltrados.map((row, idx) =>
    deLinhaPontoSupabase(row as Record<string, unknown>, idx, meta),
  );
  const mapaPontos = new Map(pontos.map((p) => [p.id, p]));

  // 2. Coletas
  const { data: coletasRaw, error: errColetas } = await supabase
    .from('coletas')
    .select('*')
    .order('data_hora', { ascending: false });

  if (errColetas) {
    throw new Error(`Erro ao consultar coletas: ${errColetas.message}`);
  }

  const coletasFiltradas = (coletasRaw ?? []).filter((row) => {
    if (isAdmin) return true;
    const rec = row as Record<string, unknown>;
    const uid = rec.user_id;
    if (uid) return uid === usuario.id;
    return mapaPontos.has(String(rec.ponto_id ?? ''));
  });

  const coletas = coletasFiltradas.map((row) =>
    deLinhaColetaSupabase(row as Record<string, unknown>, meta),
  );

  // 3. View resumo_pontos
  const { data: resumoRaw, error: errResumo } = await supabase
    .from('resumo_pontos')
    .select('*');

  if (errResumo) {
    throw new Error(`Erro ao consultar resumo_pontos: ${errResumo.message}`);
  }

  const resumoFiltrado = (resumoRaw ?? []).filter((row) => {
    if (isAdmin) return true;
    const rec = row as Record<string, unknown>;
    if (typeof rec.user_id === 'string') {
      return rec.user_id === usuario.id;
    }
    const pontoId = String(rec.ponto_id ?? rec.id ?? '');
    return mapaPontos.has(pontoId);
  });

  const resumoPontos = resumoFiltrado.map((row, idx) =>
    mapearResumoPontoView(row as Record<string, unknown>, idx, mapaPontos),
  );

  // 4. Usuários (apenas administrador)
  let usuarios: PerfilUsuario[] = [];
  if (isAdmin) {
    const { data: profilesRaw, error: errProfiles } = await supabase
      .from('profiles')
      .select('*');

    if (errProfiles) {
      throw new Error(`Erro ao consultar usuários (profiles): ${errProfiles.message}`);
    }

    usuarios = (profilesRaw ?? [])
      .map((row) => {
        const rec = row as Record<string, unknown>;
        return {
          id: String(rec.id ?? ''),
          nome:
            (typeof rec.nome === 'string' && rec.nome.trim()) ||
            (typeof rec.full_name === 'string' && rec.full_name.trim()) ||
            'Sem nome',
          email: typeof rec.email === 'string' ? rec.email : '—',
          papel: normalizarPapel(rec.papel),
          criado_em:
            typeof rec.created_at === 'string'
              ? rec.created_at
              : typeof rec.criado_em === 'string'
                ? rec.criado_em
                : '',
        };
      })
      .sort(
        (a, b) =>
          new Date(b.criado_em || 0).getTime() - new Date(a.criado_em || 0).getTime(),
      );
  }

  return {
    pontos,
    coletas,
    resumoPontos,
    usuarios,
    origem: 'supabase',
  };
}

export async function atualizarPapelPerfilSupabase(
  userId: string,
  novoPapel: 'pesquisador' | 'administrador',
): Promise<PerfilUsuario> {
  if (!isSupabaseConfigurada() || !supabase) {
    throw new Error('Supabase não configurado.');
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Sem conexão com a internet para atualizar o papel do usuário.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ papel: novoPapel })
    .eq('id', userId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(`Erro ao atualizar papel em profiles: ${error.message}`);
  }
  if (!data) {
    throw new Error('Usuário não encontrado ou permissão insuficiente para atualizar o perfil.');
  }

  const rec = data as Record<string, unknown>;
  return {
    id: String(rec.id ?? userId),
    nome:
      (typeof rec.nome === 'string' && rec.nome.trim()) || 'Sem nome',
    email: typeof rec.email === 'string' ? rec.email : '—',
    papel: normalizarPapel(rec.papel),
    criado_em:
      typeof rec.created_at === 'string'
        ? rec.created_at
        : typeof rec.criado_em === 'string'
          ? rec.criado_em
          : '',
  };
}
