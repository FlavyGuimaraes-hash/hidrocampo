import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Download,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  avaliarEnquadramentoConama,
  obterLimitesConama,
  rotuloTipoAgua,
} from '../core/conama';
import {
  formatarDataCurtaPtBr,
  formatarDataHoraPtBr,
  formatarNumeroPtBr,
} from '../core/formatters';
import { AuthUser } from '../services/authRepository';
import {
  DadosPainelControle,
  PerfilUsuario,
  atualizarPapelPerfilSupabase,
  carregarDadosPainelControle,
} from '../services/painelRepository';
import {
  ColetaCampo,
  ConfiguracaoConama,
  PeriodoTipo,
  PontoMonitoramento,
} from '../types/hidrocampo';
import { exportarCsv } from '../utils/exportadores';
import { AnimatedNumber } from './AnimatedNumber';
import { ConamaSemaforo } from './ConamaSemaforo';

interface PainelControleViewProps {
  usuario: AuthUser;
  pontosLocais: PontoMonitoramento[];
  coletasLocais: ColetaCampo[];
  configConama: ConfiguracaoConama;
  onAbrirColeta: (coleta: ColetaCampo) => void;
}

type FiltroPeriodoDias = 'todos' | '7d' | '30d' | '90d' | '365d';
type FiltroParametro =
  | 'todos'
  | 'clorofila_a'
  | 'oxigenio_dissolvido'
  | 'ph'
  | 'salinidade_psu'
  | 'temperatura_c'
  | 'condutividade_us_cm'
  | 'secchi_m';
type CampoOrdenacao =
  | 'data_hora'
  | 'ponto'
  | 'temperatura_c'
  | 'salinidade_psu'
  | 'ph'
  | 'oxigenio_dissolvido'
  | 'clorofila_a';
type MetricaComparacao =
  | 'geral'
  | 'clorofila_media'
  | 'od_medio'
  | 'ph_medio'
  | 'salinidade_media';

const CORES_SERIES = [
  '#06B6D4',
  '#14B8A6',
  '#2DD4BF',
  '#38BDF8',
  '#818CF8',
  '#F472B6',
  '#34D399',
];

function TooltipCientifico({
  active,
  payload,
  label,
  casas = 2,
  sufixo = '',
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string }>;
  label?: string;
  casas?: number;
  sufixo?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-[var(--hc-border)] bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-md dark:bg-[#0B1F2A]/95">
      {label && (
        <div className="mb-1.5 font-semibold text-[var(--hc-text)]">{label}</div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const valNum =
            typeof entry.value === 'number'
              ? entry.value
              : Number(entry.value);
          const formatado = Number.isFinite(valNum)
            ? formatarNumeroPtBr(valNum, casas)
            : String(entry.value ?? '—');
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[var(--hc-text-muted)]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: entry.color ?? '#06B6D4' }}
                />
                {entry.name}
              </span>
              <span className="font-mono-num font-bold text-[var(--hc-text)]">
                {formatado}
                {sufixo ? ` ${sufixo}` : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PainelSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Carregando painel">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="hc-card h-32 p-5">
            <div className="h-3 w-28 rounded bg-cyan-500/20" />
            <div className="mt-4 h-8 w-20 rounded bg-cyan-500/15" />
            <div className="mt-3 h-3 w-36 rounded bg-slate-400/20" />
          </div>
        ))}
      </div>
      <div className="hc-card h-56 p-6">
        <div className="h-4 w-44 rounded bg-cyan-500/20" />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="h-36 rounded-2xl bg-cyan-500/10" />
          <div className="h-36 rounded-2xl bg-cyan-500/10" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="hc-card h-72 p-6" />
        <div className="hc-card h-72 p-6" />
      </div>
    </div>
  );
}

export function PainelControleView({
  usuario,
  pontosLocais,
  coletasLocais,
  configConama,
  onAbrirColeta,
}: PainelControleViewProps) {
  const isAdmin = usuario.papel === 'administrador';

  const [abaPainel, setAbaPainel] = useState<'visao_geral' | 'usuarios'>('visao_geral');
  const [dados, setDados] = useState<DadosPainelControle | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Filtros globais
  const [filtroPontoId, setFiltroPontoId] = useState<string>('todos');
  const [filtroPeriodo, setFiltroPeriodo] = useState<FiltroPeriodoDias>('todos');

  // Filtros e ordenação da seção Dados
  const [filtroTurno, setFiltroTurno] = useState<'todos' | PeriodoTipo>('todos');
  const [filtroParametro, setFiltroParametro] = useState<FiltroParametro>('todos');
  const [ordenarCampo, setOrdenarCampo] = useState<CampoOrdenacao>('data_hora');
  const [ordenarDirecao, setOrdenarDirecao] = useState<'asc' | 'desc'>('desc');

  // Gráfico de comparação
  const [metricaComparacao, setMetricaComparacao] = useState<MetricaComparacao>('geral');

  // Gestão de usuários (admin)
  const [atualizandoUserId, setAtualizandoUserId] = useState<string | null>(null);
  const [mensagemUsuario, setMensagemUsuario] = useState<{
    tipo: 'ok' | 'erro';
    texto: string;
  } | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const resultado = await carregarDadosPainelControle(usuario, {
        pontos: pontosLocais,
        coletas: coletasLocais,
      });
      setDados(resultado);
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : 'Não foi possível carregar os dados do painel de controle.',
      );
    } finally {
      setCarregando(false);
    }
  }, [usuario, pontosLocais, coletasLocais]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (!isAdmin && abaPainel === 'usuarios') {
      setAbaPainel('visao_geral');
    }
  }, [isAdmin, abaPainel]);

  const mapaPontos = useMemo(() => {
    const lista = dados?.pontos ?? [];
    return new Map(lista.map((p) => [p.id, p]));
  }, [dados?.pontos]);

  const limiteDataPeriodo = useMemo(() => {
    if (filtroPeriodo === 'todos') return null;
    const dias =
      filtroPeriodo === '7d'
        ? 7
        : filtroPeriodo === '30d'
          ? 30
          : filtroPeriodo === '90d'
            ? 90
            : 365;
    const agora = Date.now();
    return agora - dias * 24 * 60 * 60 * 1000;
  }, [filtroPeriodo]);

  const pontosVisiveis = useMemo(() => {
    const todos = dados?.pontos ?? [];
    if (filtroPontoId === 'todos') return todos;
    return todos.filter((p) => p.id === filtroPontoId);
  }, [dados?.pontos, filtroPontoId]);

  const coletasFiltradas = useMemo(() => {
    const todas = dados?.coletas ?? [];
    return todas.filter((c) => {
      if (filtroPontoId !== 'todos' && c.ponto_id !== filtroPontoId) return false;
      if (limiteDataPeriodo !== null) {
        const ts = new Date(c.data_hora).getTime();
        if (!Number.isNaN(ts) && ts < limiteDataPeriodo) return false;
      }
      return true;
    });
  }, [dados?.coletas, filtroPontoId, limiteDataPeriodo]);

  const resumoPontosFiltrados = useMemo(() => {
    const lista = dados?.resumoPontos ?? [];
    if (filtroPontoId === 'todos') return lista;
    return lista.filter((r) => r.ponto_id === filtroPontoId);
  }, [dados?.resumoPontos, filtroPontoId]);

  // KPIs + Sparklines
  const serieClorofilaSpark = useMemo(
    () =>
      [...coletasFiltradas]
        .sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime())
        .filter((c) => c.clorofila_a !== null && c.clorofila_a !== undefined)
        .map((c) => ({
          data: formatarDataCurtaPtBr(c.data_hora),
          valor: Number(c.clorofila_a),
        })),
    [coletasFiltradas],
  );

  const serieOdSpark = useMemo(
    () =>
      [...coletasFiltradas]
        .sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime())
        .filter((c) => c.oxigenio_dissolvido !== null && c.oxigenio_dissolvido !== undefined)
        .map((c) => ({
          data: formatarDataCurtaPtBr(c.data_hora),
          valor: Number(c.oxigenio_dissolvido),
        })),
    [coletasFiltradas],
  );

  const clorofilaMedia = useMemo(() => {
    if (serieClorofilaSpark.length === 0) return null;
    const soma = serieClorofilaSpark.reduce((acc, item) => acc + item.valor, 0);
    return soma / serieClorofilaSpark.length;
  }, [serieClorofilaSpark]);

  const ultimaColeta = useMemo(() => {
    if (coletasFiltradas.length === 0) return null;
    return [...coletasFiltradas].sort(
      (a, b) => new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime(),
    )[0];
  }, [coletasFiltradas]);

  // Gráfico 1: Coletas por mês (Recharts)
  const dadosColetasPorMes = useMemo(() => {
    const mapa = new Map<string, { chave: string; mesLabel: string; total: number }>();
    const ordenadas = [...coletasFiltradas].sort(
      (a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime(),
    );
    for (const c of ordenadas) {
      const dt = new Date(c.data_hora);
      if (Number.isNaN(dt.getTime())) continue;
      const chave = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const mesLabel = new Intl.DateTimeFormat('pt-BR', {
        month: 'short',
        year: '2-digit',
      })
        .format(dt)
        .replace('.', '');
      const atual = mapa.get(chave);
      if (atual) {
        atual.total += 1;
      } else {
        mapa.set(chave, { chave, mesLabel, total: 1 });
      }
    }
    return Array.from(mapa.values());
  }, [coletasFiltradas]);

  // Gráfico 2: Clorofila-a por ponto ao longo do tempo + linhas de referência CONAMA
  const { dadosSerieClorofila, seriesPontosClorofila, referenciasConamaCl } = useMemo(() => {
    const comCl = [...coletasFiltradas]
      .filter((c) => c.clorofila_a !== null && c.clorofila_a !== undefined)
      .sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime());

    const chavesPontos = Array.from(new Set(comCl.map((c) => c.ponto_id)));
    const series = chavesPontos.map((pid, idx) => {
      const p = mapaPontos.get(pid);
      return {
        pontoId: pid,
        rotulo: p ? `${p.codigo} — ${p.nome}` : 'Ponto',
        cor: CORES_SERIES[idx % CORES_SERIES.length],
      };
    });

    const porData = new Map<string, Record<string, string | number>>();
    for (const c of comCl) {
      const dataRotulo = formatarDataCurtaPtBr(c.data_hora);
      const registro = porData.get(c.data_hora) ?? {
        dataIso: c.data_hora,
        dataRotulo,
      };
      registro[c.ponto_id] = Number(c.clorofila_a);
      porData.set(c.data_hora, registro);
    }

    const refsMap = new Map<number, { valor: number; rotulo: string }>();
    for (const p of pontosVisiveis) {
      const lim = obterLimitesConama(p.tipo_agua, configConama, p.classe_conama_id);
      if (lim.clorofila_max !== null && !refsMap.has(lim.clorofila_max)) {
        refsMap.set(lim.clorofila_max, {
          valor: lim.clorofila_max,
          rotulo: `CONAMA (${lim.referencia_classe.split(' (')[0]}): ${formatarNumeroPtBr(lim.clorofila_max, 1)} µg/L`,
        });
      }
    }

    return {
      dadosSerieClorofila: Array.from(porData.values()),
      seriesPontosClorofila: series,
      referenciasConamaCl: Array.from(refsMap.values()),
    };
  }, [coletasFiltradas, mapaPontos, pontosVisiveis, configConama]);

  // Gráfico 3: Comparação entre pontos
  const dadosComparacaoPontos = useMemo(() => {
    return resumoPontosFiltrados.map((r) => ({
      nome: r.codigo ? `${r.codigo}` : r.nome,
      nomeCompleto: r.codigo ? `${r.codigo} — ${r.nome}` : r.nome,
      clorofila_media: r.clorofila_media ?? 0,
      od_medio: r.od_medio ?? 0,
      ph_medio: r.ph_medio ?? 0,
      salinidade_media: r.salinidade_media ?? 0,
    }));
  }, [resumoPontosFiltrados]);

  // Seção 4: Alertas (coletas recentes com parâmetros fora do padrão: OD, pH, salinidade)
  const alertasForaPadrao = useMemo(() => {
    const recentes = [...coletasFiltradas].sort(
      (a, b) => new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime(),
    );

    const lista: {
      coleta: ColetaCampo;
      ponto: PontoMonitoramento | undefined;
      itensCriticos: {
        rotulo: string;
        valorTexto: string;
        criterio: string;
      }[];
    }[] = [];

    for (const c of recentes) {
      const ponto = mapaPontos.get(c.ponto_id);
      const enq = avaliarEnquadramentoConama(
        ponto?.tipo_agua ?? 'doce',
        c,
        configConama,
        ponto?.classe_conama_id,
      );

      const fora = enq.itens.filter(
        (item) =>
          item.status === 'nao_atende' &&
          (item.parametro === 'oxigenio_dissolvido' ||
            item.parametro === 'ph' ||
            item.parametro === 'salinidade'),
      );

      if (fora.length > 0) {
        lista.push({
          coleta: c,
          ponto,
          itensCriticos: fora.map((i) => ({
            rotulo: i.rotulo,
            valorTexto: `${formatarNumeroPtBr(i.valor, 2)}${i.unidade ? ` ${i.unidade}` : ''}`,
            criterio: i.criterio_texto,
          })),
        });
      }
    }

    return lista;
  }, [coletasFiltradas, mapaPontos, configConama]);

  // Seção 6: Tabela de Dados com filtros (ponto, período, parâmetro) e ordenação
  const dadosTabelaFiltrados = useMemo(() => {
    const filtrada = coletasFiltradas.filter((c) => {
      if (filtroTurno !== 'todos' && c.periodo !== filtroTurno) return false;
      if (filtroParametro !== 'todos') {
        const val = c[filtroParametro];
        if (val === null || val === undefined) return false;
      }
      return true;
    });

    const fator = ordenarDirecao === 'asc' ? 1 : -1;
    return [...filtrada].sort((a, b) => {
      if (ordenarCampo === 'data_hora') {
        return (
          (new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime()) * fator
        );
      }
      if (ordenarCampo === 'ponto') {
        const pa = mapaPontos.get(a.ponto_id)?.codigo ?? '';
        const pb = mapaPontos.get(b.ponto_id)?.codigo ?? '';
        return pa.localeCompare(pb, 'pt-BR') * fator;
      }
      const va = a[ordenarCampo] ?? -Infinity;
      const vb = b[ordenarCampo] ?? -Infinity;
      return (Number(va) - Number(vb)) * fator;
    });
  }, [
    coletasFiltradas,
    filtroTurno,
    filtroParametro,
    ordenarCampo,
    ordenarDirecao,
    mapaPontos,
  ]);

  const alternarOrdenacao = (campo: CampoOrdenacao) => {
    if (ordenarCampo === campo) {
      setOrdenarDirecao((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrdenarCampo(campo);
      setOrdenarDirecao(campo === 'data_hora' ? 'desc' : 'asc');
    }
  };

  const renderIconeOrdem = (campo: CampoOrdenacao) => {
    if (ordenarCampo !== campo) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-45" aria-hidden="true" />;
    }
    return ordenarDirecao === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
    );
  };

  const handleAlterarPapelUsuario = async (
    alvo: PerfilUsuario,
    novoPapel: 'pesquisador' | 'administrador',
  ) => {
    if (alvo.papel === novoPapel) return;
    setMensagemUsuario(null);
    setAtualizandoUserId(alvo.id);
    try {
      const atualizado = await atualizarPapelPerfilSupabase(alvo.id, novoPapel);
      setDados((prev) =>
        prev
          ? {
              ...prev,
              usuarios: prev.usuarios.map((u) =>
                u.id === atualizado.id ? atualizado : u,
              ),
            }
          : prev,
      );
      setMensagemUsuario({
        tipo: 'ok',
        texto: `Papel de ${atualizado.nome} atualizado para ${
          novoPapel === 'administrador' ? 'Administrador' : 'Pesquisador'
        }.`,
      });
    } catch (e) {
      setMensagemUsuario({
        tipo: 'erro',
        texto:
          e instanceof Error
            ? e.message
            : 'Não foi possível alterar o papel do usuário.',
      });
    } finally {
      setAtualizandoUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Filtros Globais */}
      <header className="hc-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-[var(--hc-text)]">
                Painel de controle
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${
                  isAdmin
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-[#2DD4BF]'
                    : 'border-teal-500/35 bg-teal-500/10 text-teal-800 dark:text-teal-300'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {isAdmin ? 'Administrador · Visão global' : 'Pesquisador · Meus dados'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
              Indicadores, enquadramento CONAMA nº 357/2005 e análise consolidada via{' '}
              {dados?.origem === 'local' ? 'reserva local offline' : 'Supabase'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <div className="inline-flex rounded-xl border border-[var(--hc-border-subtle)] bg-slate-100/80 p-1 dark:bg-[#0B1F2A]">
                <button
                  type="button"
                  onClick={() => setAbaPainel('visao_geral')}
                  className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                    abaPainel === 'visao_geral'
                      ? 'bg-gradient-to-r from-[#06B6D4] to-[#14B8A6] text-[#062129]'
                      : 'text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]'
                  }`}
                >
                  Visão geral
                </button>
                <button
                  type="button"
                  onClick={() => setAbaPainel('usuarios')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                    abaPainel === 'usuarios'
                      ? 'bg-gradient-to-r from-[#06B6D4] to-[#14B8A6] text-[#062129]'
                      : 'text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Usuários</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void carregar()}
              disabled={carregando}
              className="hc-btn-secondary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-cyan-500 ${carregando ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        {abaPainel === 'visao_geral' && (
          <div className="grid gap-3 border-t border-[var(--hc-border-subtle)] pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label
                htmlFor="painel-filtro-ponto"
                className="block text-[11px] font-medium text-[var(--hc-text-muted)]"
              >
                Filtro global: Ponto
              </label>
              <select
                id="painel-filtro-ponto"
                value={filtroPontoId}
                onChange={(e) => setFiltroPontoId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
              >
                <option value="todos">Todos os pontos</option>
                {(dados?.pontos ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo} — {p.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="painel-filtro-periodo"
                className="block text-[11px] font-medium text-[var(--hc-text-muted)]"
              >
                Filtro global: Período
              </label>
              <select
                id="painel-filtro-periodo"
                value={filtroPeriodo}
                onChange={(e) => setFiltroPeriodo(e.target.value as FiltroPeriodoDias)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
              >
                <option value="todos">Todos os períodos</option>
                <option value="7d">Últimos 7 dias</option>
                <option value="30d">Últimos 30 dias</option>
                <option value="90d">Últimos 90 dias</option>
                <option value="365d">Últimos 12 meses</option>
              </select>
            </div>
          </div>
        )}
      </header>

      {dados?.aviso && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-900 dark:text-amber-200">
          {dados.aviso}
        </div>
      )}

      {carregando ? (
        <PainelSkeleton />
      ) : erro ? (
        <div className="hc-card flex flex-col items-start gap-3 border-red-500/40 bg-red-500/10 p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-red-700 dark:text-red-300">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <span>Erro ao carregar dados do painel</span>
          </div>
          <p className="text-xs text-red-800 dark:text-red-200">{erro}</p>
          <button
            type="button"
            onClick={() => void carregar()}
            className="hc-btn-primary min-h-[42px] rounded-xl px-4 py-2 text-xs"
          >
            Tentar novamente
          </button>
        </div>
      ) : abaPainel === 'usuarios' && isAdmin ? (
        /* Seção 5: Usuários (apenas administrador) */
        <section className="hc-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--hc-text)]">
                Usuários cadastrados
              </h2>
              <p className="text-xs text-[var(--hc-text-muted)]">
                Gerenciamento de perfis e permissões na tabela profiles do Supabase.
              </p>
            </div>
            <span className="font-mono-num rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              {dados?.usuarios.length ?? 0} usuário(s)
            </span>
          </div>

          {mensagemUsuario && (
            <div
              className={`rounded-xl border p-3.5 text-xs font-medium ${
                mensagemUsuario.tipo === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/12 text-red-700 dark:text-red-300'
              }`}
            >
              {mensagemUsuario.texto}
            </div>
          )}

          {(dados?.usuarios.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--hc-border)] py-10 text-center text-sm text-[var(--hc-text-muted)]">
              Nenhum usuário retornado pela tabela profiles.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--hc-border)] text-xs font-semibold text-[var(--hc-text-muted)]">
                    <th className="py-3 pr-4">Nome</th>
                    <th className="px-4 py-3">E-mail</th>
                    <th className="px-4 py-3">Papel</th>
                    <th className="px-4 py-3">Data de cadastro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hc-border-subtle)]">
                  {dados?.usuarios.map((u) => {
                    const ocupando = atualizandoUserId === u.id;
                    return (
                      <tr key={u.id} className="hover:bg-cyan-500/5">
                        <td className="py-3 pr-4 font-semibold text-[var(--hc-text)]">
                          {u.nome}
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs text-[var(--hc-text-muted)]">
                          {u.email}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Papel de ${u.nome}`}
                            value={u.papel === 'administrador' ? 'administrador' : 'pesquisador'}
                            disabled={ocupando}
                            onChange={(e) =>
                              void handleAlterarPapelUsuario(
                                u,
                                e.target.value as 'pesquisador' | 'administrador',
                              )
                            }
                            className="min-h-[40px] rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 disabled:opacity-50 dark:bg-[#0B1F2A]/80"
                          >
                            <option value="pesquisador">Pesquisador</option>
                            <option value="administrador">Administrador</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs text-[var(--hc-text-muted)]">
                          {u.criado_em ? formatarDataHoraPtBr(u.criado_em) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* 1. Cartões de resumo (KPIs) com sparkline */}
          <section
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
              isAdmin ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
            }`}
          >
            <div className="hc-card flex flex-col justify-between p-5">
              <div className="text-xs font-medium text-[var(--hc-text-muted)]">
                Total de pontos
              </div>
              <div className="mt-2 font-mono-num text-3xl font-bold text-[var(--hc-text)]">
                <AnimatedNumber valor={pontosVisiveis.length} casasDecimais={0} />
              </div>
              <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
                Estações monitoradas
              </div>
            </div>

            <div className="hc-card flex items-end justify-between gap-2 p-5">
              <div>
                <div className="text-xs font-medium text-[var(--hc-text-muted)]">
                  Total de coletas
                </div>
                <div className="mt-2 font-mono-num text-3xl font-bold text-[var(--hc-text)]">
                  <AnimatedNumber valor={coletasFiltradas.length} casasDecimais={0} />
                </div>
                <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
                  No filtro selecionado
                </div>
              </div>
              {serieOdSpark.length >= 2 && (
                <div className="h-12 w-20 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={serieOdSpark}>
                      <Area
                        type="monotone"
                        dataKey="valor"
                        stroke="#14B8A6"
                        fill="#14B8A6"
                        fillOpacity={0.2}
                        strokeWidth={2}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {isAdmin && (
              <div className="hc-card flex flex-col justify-between p-5">
                <div className="text-xs font-medium text-[var(--hc-text-muted)]">
                  Usuários
                </div>
                <div className="mt-2 font-mono-num text-3xl font-bold text-[var(--hc-text)]">
                  <AnimatedNumber valor={dados?.usuarios.length ?? 0} casasDecimais={0} />
                </div>
                <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
                  Contas em profiles
                </div>
              </div>
            )}

            <div className="hc-card flex flex-col justify-between p-5">
              <div className="text-xs font-medium text-[var(--hc-text-muted)]">
                Última coleta
              </div>
              <div className="mt-2 font-mono-num text-base font-bold text-cyan-700 dark:text-cyan-300">
                {ultimaColeta ? formatarDataHoraPtBr(ultimaColeta.data_hora) : '—'}
              </div>
              <div className="mt-1 truncate text-xs text-[var(--hc-text-muted)]">
                {ultimaColeta
                  ? `${mapaPontos.get(ultimaColeta.ponto_id)?.codigo ?? ''} ${
                      mapaPontos.get(ultimaColeta.ponto_id)?.nome ?? ''
                    }`
                  : 'Sem registros'}
              </div>
            </div>

            <div className="hc-card flex items-end justify-between gap-2 p-5">
              <div>
                <div className="text-xs font-medium text-[var(--hc-text-muted)]">
                  Clorofila-a média
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono-num text-3xl font-bold text-teal-700 dark:text-[#2DD4BF]">
                    <AnimatedNumber valor={clorofilaMedia} casasDecimais={3} />
                  </span>
                  <span className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                    µg/L
                  </span>
                </div>
                <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
                  Tendência tricromática
                </div>
              </div>
              {serieClorofilaSpark.length >= 2 && (
                <div className="h-12 w-20 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={serieClorofilaSpark}>
                      <Area
                        type="monotone"
                        dataKey="valor"
                        stroke="#06B6D4"
                        fill="#06B6D4"
                        fillOpacity={0.22}
                        strokeWidth={2}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* 2. Situação dos pontos (view resumo_pontos) */}
          <section className="hc-card space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-[var(--hc-text)]">
                Situação dos pontos
              </h2>
              <p className="text-xs text-[var(--hc-text-muted)]">
                Médias consolidadas pela view resumo_pontos e enquadramento CONAMA nº 357/2005.
              </p>
            </div>

            {resumoPontosFiltrados.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--hc-border)] py-10 text-center text-sm text-[var(--hc-text-muted)]">
                Nenhum ponto disponível em resumo_pontos para o filtro selecionado.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {resumoPontosFiltrados.map((item) => {
                  const enq = avaliarEnquadramentoConama(
                    item.tipo_agua,
                    {
                      ph: item.ph_medio,
                      oxigenio_dissolvido: item.od_medio,
                      salinidade_psu: item.salinidade_media,
                      clorofila_a: item.clorofila_media,
                    },
                    configConama,
                    item.classe_conama_id,
                  );

                  return (
                    <article
                      key={item.ponto_id}
                      className="rounded-2xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-4 dark:bg-[#0B1F2A]/60"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-[var(--hc-text)]">
                            {item.codigo} — {item.nome}
                          </h3>
                          <p className="text-xs text-[var(--hc-text-muted)]">
                            {rotuloTipoAgua(item.tipo_agua)} ·{' '}
                            <span className="font-mono-num">{item.total_coletas}</span>{' '}
                            coleta(s)
                          </p>
                        </div>
                        <ConamaSemaforo status={enq.geral} />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-3 rounded-xl border border-[var(--hc-border-subtle)] bg-white/80 p-3 dark:bg-[#0F2E3D]/70">
                        <div>
                          <div className="text-[11px] text-[var(--hc-text-muted)]">
                            OD médio
                          </div>
                          <div className="font-mono-num text-sm font-bold text-[var(--hc-text)]">
                            {formatarNumeroPtBr(item.od_medio, 2)}{' '}
                            <span className="text-[11px] font-normal text-[var(--hc-text-muted)]">
                              mg/L
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[var(--hc-text-muted)]">
                            Clorofila média
                          </div>
                          <div className="font-mono-num text-sm font-bold text-cyan-700 dark:text-[#2DD4BF]">
                            {formatarNumeroPtBr(item.clorofila_media, 3)}{' '}
                            <span className="text-[11px] font-normal text-[var(--hc-text-muted)]">
                              µg/L
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[var(--hc-text-muted)]">
                            Última coleta
                          </div>
                          <div className="font-mono-num text-xs font-semibold text-[var(--hc-text)]">
                            {item.ultima_coleta
                              ? formatarDataCurtaPtBr(item.ultima_coleta)
                              : '—'}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Gráficos (Recharts) */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* 3a. Coletas por mês */}
            <div className="hc-card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-base font-bold text-[var(--hc-text)]">
                  Coletas por mês
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Volume mensal de campanhas registradas
                </p>
              </div>

              {dadosColetasPorMes.length === 0 ? (
                <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[var(--hc-border)] text-xs text-[var(--hc-text-muted)]">
                  Sem coletas no período selecionado.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosColetasPorMes}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(6, 182, 212, 0.15)"
                      />
                      <XAxis
                        dataKey="mesLabel"
                        tick={{ fontSize: 11, fill: 'currentColor' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: 'currentColor' }}
                      />
                      <Tooltip content={<TooltipCientifico casas={0} />} />
                      <Bar
                        dataKey="total"
                        name="Coletas"
                        fill="#06B6D4"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* 3b. Comparação entre pontos */}
            <div className="hc-card p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[var(--hc-text)]">
                    Comparação entre pontos
                  </h2>
                  <p className="text-xs text-[var(--hc-text-muted)]">
                    Indicadores médios por estação
                  </p>
                </div>
                <select
                  aria-label="Indicador de comparação entre pontos"
                  value={metricaComparacao}
                  onChange={(e) =>
                    setMetricaComparacao(e.target.value as MetricaComparacao)
                  }
                  className="min-h-[38px] rounded-xl border border-[var(--hc-border)] bg-white/80 px-2.5 py-1 text-xs font-medium text-[var(--hc-text)] dark:bg-[#0B1F2A]/80"
                >
                  <option value="geral">OD, pH e Clorofila-a</option>
                  <option value="clorofila_media">Clorofila-a (µg/L)</option>
                  <option value="od_medio">OD (mg/L)</option>
                  <option value="ph_medio">pH</option>
                  <option value="salinidade_media">Salinidade (‰)</option>
                </select>
              </div>

              {dadosComparacaoPontos.length === 0 ? (
                <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[var(--hc-border)] text-xs text-[var(--hc-text-muted)]">
                  Sem dados comparativos disponíveis.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dadosComparacaoPontos}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(6, 182, 212, 0.15)"
                      />
                      <XAxis
                        dataKey="nome"
                        tick={{ fontSize: 11, fill: 'currentColor' }}
                      />
                      <YAxis
                        tickFormatter={(v) => formatarNumeroPtBr(Number(v), 1)}
                        tick={{ fontSize: 11, fill: 'currentColor' }}
                      />
                      <Tooltip content={<TooltipCientifico casas={2} />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {metricaComparacao === 'geral' ? (
                        <>
                          <Bar
                            dataKey="od_medio"
                            name="OD médio (mg/L)"
                            fill="#14B8A6"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="ph_medio"
                            name="pH médio"
                            fill="#38BDF8"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="clorofila_media"
                            name="Clorofila-a (µg/L)"
                            fill="#06B6D4"
                            radius={[4, 4, 0, 0]}
                          />
                        </>
                      ) : (
                        <Bar
                          dataKey={metricaComparacao}
                          name={
                            metricaComparacao === 'clorofila_media'
                              ? 'Clorofila-a (µg/L)'
                              : metricaComparacao === 'od_medio'
                                ? 'OD médio (mg/L)'
                                : metricaComparacao === 'ph_medio'
                                  ? 'pH médio'
                                  : 'Salinidade média (‰)'
                          }
                          fill="#06B6D4"
                          radius={[6, 6, 0, 0]}
                        />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* 3c. Clorofila-a por ponto ao longo do tempo com linhas CONAMA */}
            <div className="hc-card p-5 sm:p-6 lg:col-span-2">
              <div className="mb-4">
                <h2 className="text-base font-bold text-[var(--hc-text)]">
                  Clorofila-a por ponto ao longo do tempo
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Evolução temporal (µg/L) com linhas de referência CONAMA nº 357/2005 em âmbar.
                </p>
              </div>

              {dadosSerieClorofila.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--hc-border)] text-xs text-[var(--hc-text-muted)]">
                  Sem leituras de clorofila-a no filtro selecionado.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dadosSerieClorofila}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(6, 182, 212, 0.15)"
                      />
                      <XAxis
                        dataKey="dataRotulo"
                        tick={{ fontSize: 11, fill: 'currentColor' }}
                      />
                      <YAxis
                        tickFormatter={(v) => formatarNumeroPtBr(Number(v), 2)}
                        tick={{ fontSize: 11, fill: 'currentColor' }}
                      />
                      <Tooltip content={<TooltipCientifico casas={3} sufixo="µg/L" />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {referenciasConamaCl.map((ref) => (
                        <ReferenceLine
                          key={ref.rotulo}
                          y={ref.valor}
                          stroke="#F59E0B"
                          strokeDasharray="6 4"
                          label={{
                            value: ref.rotulo,
                            position: 'insideTopRight',
                            fill: '#F59E0B',
                            fontSize: 11,
                          }}
                        />
                      ))}
                      {seriesPontosClorofila.map((s) => (
                        <Line
                          key={s.pontoId}
                          type="monotone"
                          dataKey={s.pontoId}
                          name={s.rotulo}
                          stroke={s.cor}
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                          connectNulls
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* 4. Alertas: coletas recentes com parâmetros fora do padrão */}
          <section className="hc-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--hc-text)]">
                  Alertas de enquadramento
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Coletas recentes com OD, pH ou salinidade fora do padrão CONAMA nº 357/2005.
                </p>
              </div>
              <span className="font-mono-num rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-700 dark:text-red-300">
                {alertasForaPadrao.length} alerta(s)
              </span>
            </div>

            {alertasForaPadrao.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-5 text-center text-xs font-medium text-emerald-800 dark:text-emerald-200">
                Nenhuma coleta com OD, pH ou salinidade fora do padrão nos filtros atuais.
              </div>
            ) : (
              <div className="divide-y divide-[var(--hc-border-subtle)] rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 dark:bg-[#0B1F2A]/60">
                {alertasForaPadrao.slice(0, 8).map((alerta) => (
                  <div
                    key={alerta.coleta.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <AlertTriangle
                          className="h-4 w-4 shrink-0 text-[#EF4444]"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-bold text-[var(--hc-text)]">
                          {alerta.ponto
                            ? `${alerta.ponto.codigo} — ${alerta.ponto.nome}`
                            : 'Ponto'}
                        </span>
                        <span className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                          {formatarDataHoraPtBr(alerta.coleta.data_hora)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {alerta.itensCriticos.map((item) => (
                          <span
                            key={item.rotulo}
                            className="inline-flex items-center gap-1 rounded-full border border-red-500/35 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-700 dark:text-red-300"
                          >
                            <strong>{item.rotulo}:</strong>{' '}
                            <span className="font-mono-num">{item.valorTexto}</span>{' '}
                            <span>(padrão {item.criterio})</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAbrirColeta(alerta.coleta)}
                      className="hc-btn-secondary inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    >
                      <span>Abrir coleta</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 6. Dados: tabela de coletas com filtros, ordenação e Exportar CSV */}
          <section className="hc-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-[var(--hc-text)]">
                  Dados de coletas
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Tabela completa com filtros, ordenação por coluna e exportação CSV.
                </p>
              </div>

              <button
                type="button"
                disabled={dadosTabelaFiltrados.length === 0}
                onClick={() =>
                  exportarCsv(dadosTabelaFiltrados, dados?.pontos ?? [], configConama)
                }
                className="hc-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Exportar CSV</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[var(--hc-text-muted)]">
                  Ponto
                </label>
                <select
                  value={filtroPontoId}
                  onChange={(e) => setFiltroPontoId(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-xs text-[var(--hc-text)] dark:bg-[#0B1F2A]/80"
                >
                  <option value="todos">Todos os pontos</option>
                  {(dados?.pontos ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} — {p.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[var(--hc-text-muted)]">
                  Período do dia
                </label>
                <select
                  value={filtroTurno}
                  onChange={(e) =>
                    setFiltroTurno(e.target.value as 'todos' | PeriodoTipo)
                  }
                  className="min-h-[42px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-xs text-[var(--hc-text)] dark:bg-[#0B1F2A]/80"
                >
                  <option value="todos">Todos (Manhã / Tarde / Noite)</option>
                  <option value="manha">Manhã</option>
                  <option value="tarde">Tarde</option>
                  <option value="noite">Noite</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[var(--hc-text-muted)]">
                  Parâmetro medido
                </label>
                <select
                  value={filtroParametro}
                  onChange={(e) =>
                    setFiltroParametro(e.target.value as FiltroParametro)
                  }
                  className="min-h-[42px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-xs text-[var(--hc-text)] dark:bg-[#0B1F2A]/80"
                >
                  <option value="todos">Todos os parâmetros</option>
                  <option value="clorofila_a">Com Clorofila-a</option>
                  <option value="oxigenio_dissolvido">Com Oxigênio Dissolvido (OD)</option>
                  <option value="ph">Com pH</option>
                  <option value="salinidade_psu">Com Salinidade</option>
                  <option value="temperatura_c">Com Temperatura</option>
                  <option value="condutividade_us_cm">Com Condutividade</option>
                  <option value="secchi_m">Com Secchi</option>
                </select>
              </div>
            </div>

            {dadosTabelaFiltrados.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--hc-border)] py-10 text-center text-sm text-[var(--hc-text-muted)]">
                Nenhuma coleta encontrada para os filtros aplicados.
              </div>
            ) : (
              <div className="max-h-[440px] overflow-auto rounded-xl border border-[var(--hc-border-subtle)]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 border-b border-[var(--hc-border)] bg-slate-100/95 font-semibold text-[var(--hc-text-muted)] backdrop-blur-md dark:bg-[#0F2E3D]/95">
                    <tr>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('data_hora')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>Data/Hora</span>
                          {renderIconeOrdem('data_hora')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('ponto')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>Ponto</span>
                          {renderIconeOrdem('ponto')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">Período / Maré</th>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('temperatura_c')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>Temp (°C)</span>
                          {renderIconeOrdem('temperatura_c')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('salinidade_psu')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>Salin. (‰)</span>
                          {renderIconeOrdem('salinidade_psu')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('ph')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>pH</span>
                          {renderIconeOrdem('ph')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('oxigenio_dissolvido')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>OD (mg/L)</span>
                          {renderIconeOrdem('oxigenio_dissolvido')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={() => alternarOrdenacao('clorofila_a')}
                          className="inline-flex items-center gap-1 hover:text-[var(--hc-text)]"
                        >
                          <span>Cl-a (µg/L)</span>
                          {renderIconeOrdem('clorofila_a')}
                        </button>
                      </th>
                      <th className="px-3.5 py-3">CONAMA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hc-border-subtle)]">
                    {dadosTabelaFiltrados.map((c) => {
                      const ponto = mapaPontos.get(c.ponto_id);
                      const enq = avaliarEnquadramentoConama(
                        ponto?.tipo_agua ?? 'doce',
                        c,
                        configConama,
                        ponto?.classe_conama_id,
                      );
                      return (
                        <tr
                          key={c.id}
                          onClick={() => onAbrirColeta(c)}
                          className="cursor-pointer transition-colors hover:bg-cyan-500/8"
                        >
                          <td className="px-3.5 py-3 font-mono-num whitespace-nowrap text-[var(--hc-text)]">
                            {formatarDataHoraPtBr(c.data_hora)}
                          </td>
                          <td className="px-3.5 py-3 font-semibold text-[var(--hc-text)]">
                            {ponto ? `${ponto.codigo} — ${ponto.nome}` : 'Ponto'}
                          </td>
                          <td className="px-3.5 py-3 text-[var(--hc-text-muted)]">
                            {c.periodo} · {c.mare}
                          </td>
                          <td className="px-3.5 py-3 font-mono-num">
                            {formatarNumeroPtBr(c.temperatura_c, 1)}
                          </td>
                          <td className="px-3.5 py-3 font-mono-num">
                            {formatarNumeroPtBr(c.salinidade_psu, 2)}
                          </td>
                          <td className="px-3.5 py-3 font-mono-num">
                            {formatarNumeroPtBr(c.ph, 2)}
                          </td>
                          <td className="px-3.5 py-3 font-mono-num">
                            {formatarNumeroPtBr(c.oxigenio_dissolvido, 2)}
                          </td>
                          <td className="px-3.5 py-3 font-mono-num font-bold text-cyan-700 dark:text-[#2DD4BF]">
                            {formatarNumeroPtBr(c.clorofila_a, 3)}
                          </td>
                          <td className="px-3.5 py-3">
                            <ConamaSemaforo status={enq.geral} compacto />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
