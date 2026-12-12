import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { classificarEstadoTrofico } from '../core/trofico';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PeriodoTipo,
  PontoMonitoramento,
} from '../types/hidrocampo';
import {
  exportarBackupJson,
  exportarCsv,
  exportarPdfCampanha,
} from '../utils/exportadores';
import { ConamaSemaforo } from './ConamaSemaforo';

interface HistoricoViewProps {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  configConama: ConfiguracaoConama;
  equacao: EquacaoClorofilaConfig;
  pontoFiltroInicial?: string | null;
  onEditarColeta: (coleta: ColetaCampo) => void;
  onRemoverColeta: (id: string) => void;
}

type ParametroGrafico = 'clorofila_a' | 'oxigenio_dissolvido' | 'ph' | 'salinidade_psu';

export function HistoricoView({
  pontos,
  coletas,
  configConama,
  equacao,
  pontoFiltroInicial,
  onEditarColeta,
  onRemoverColeta,
}: HistoricoViewProps) {
  const [aba, setAba] = useState<'historico' | 'comparacao'>('historico');
  const [pontoIdFiltro, setPontoIdFiltro] = useState<string>(
    pontoFiltroInicial ?? 'todos',
  );
  const [periodoFiltro, setPeriodoFiltro] = useState<'todos' | PeriodoTipo>('todos');
  const [parametroGrafico, setParametroGrafico] =
    useState<ParametroGrafico>('clorofila_a');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const mapaPontos = useMemo(
    () => new Map(pontos.map((p) => [p.id, p])),
    [pontos],
  );

  const coletasFiltradas = useMemo(() => {
    return coletas.filter((c) => {
      if (pontoIdFiltro !== 'todos' && c.ponto_id !== pontoIdFiltro) return false;
      if (periodoFiltro !== 'todos' && c.periodo !== periodoFiltro) return false;
      return true;
    });
  }, [coletas, pontoIdFiltro, periodoFiltro]);

  const serieGrafico = useMemo(() => {
    const ordenada = [...coletasFiltradas].sort(
      (a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime(),
    );
    return ordenada
      .map((c) => ({
        coleta: c,
        ponto: mapaPontos.get(c.ponto_id),
        valor: c[parametroGrafico],
      }))
      .filter((item) => item.valor !== null && item.valor !== undefined);
  }, [coletasFiltradas, mapaPontos, parametroGrafico]);

  const pontoReferenciaConama =
    pontoIdFiltro !== 'todos'
      ? mapaPontos.get(pontoIdFiltro) ?? pontos[0]
      : pontos[0];

  const linhasReferencia = useMemo(() => {
    if (!pontoReferenciaConama) return [];
    const lim = obterLimitesConama(
      pontoReferenciaConama.tipo_agua,
      configConama,
      pontoReferenciaConama.classe_conama_id,
    );
    const refs: { valor: number; rotulo: string }[] = [];
    if (parametroGrafico === 'clorofila_a' && lim.clorofila_max !== null) {
      refs.push({
        valor: lim.clorofila_max,
        rotulo: `CONAMA máx. ${formatarNumeroPtBr(lim.clorofila_max, 1)} µg/L`,
      });
    }
    if (parametroGrafico === 'oxigenio_dissolvido' && lim.od_min !== null) {
      refs.push({
        valor: lim.od_min,
        rotulo: `CONAMA mín. ${formatarNumeroPtBr(lim.od_min, 1)} mg/L`,
      });
    }
    if (parametroGrafico === 'ph') {
      if (lim.ph_min !== null) {
        refs.push({
          valor: lim.ph_min,
          rotulo: `pH mín. ${formatarNumeroPtBr(lim.ph_min, 1)}`,
        });
      }
      if (lim.ph_max !== null) {
        refs.push({
          valor: lim.ph_max,
          rotulo: `pH máx. ${formatarNumeroPtBr(lim.ph_max, 1)}`,
        });
      }
    }
    if (parametroGrafico === 'salinidade_psu' && lim.salinidade_max !== null) {
      refs.push({
        valor: lim.salinidade_max,
        rotulo: `Salin. máx. ${formatarNumeroPtBr(lim.salinidade_max, 1)} ‰`,
      });
    }
    return refs;
  }, [pontoReferenciaConama, configConama, parametroGrafico]);

  const svgW = 760;
  const svgH = 260;
  const padL = 52;
  const padR = 24;
  const padT = 26;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const todosValores = [
    ...serieGrafico.map((s) => Number(s.valor)),
    ...linhasReferencia.map((r) => r.valor),
  ];
  const minVal = todosValores.length > 0 ? Math.min(0, ...todosValores) : 0;
  const maxValBruto = todosValores.length > 0 ? Math.max(...todosValores) : 10;
  const maxVal = maxValBruto === minVal ? minVal + 10 : maxValBruto * 1.15;

  const xPos = (i: number, total: number) =>
    total <= 1 ? padL + plotW / 2 : padL + (i / (total - 1)) * plotW;
  const yPos = (v: number) =>
    padT + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;

  const rotuloParametro = (p: ParametroGrafico) => {
    switch (p) {
      case 'clorofila_a':
        return 'Clorofila-a (µg/L)';
      case 'oxigenio_dissolvido':
        return 'Oxigênio Dissolvido (mg/L)';
      case 'ph':
        return 'pH';
      case 'salinidade_psu':
        return 'Salinidade (‰)';
    }
  };

  const pontoHover = hoverIdx !== null ? serieGrafico[hoverIdx] : null;

  return (
    <div className="space-y-6">
      {/* Cabeçalho e exportações */}
      <div className="hc-card flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--hc-text)]">
            Histórico e Análise
          </h1>
          <p className="text-sm text-[var(--hc-text-muted)]">
            Séries temporais com linhas de referência CONAMA nº 357/2005 e exportação de campanha.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportarCsv(coletasFiltradas, pontos, configConama)}
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportarPdfCampanha(
                'Relatório de Monitoramento',
                coletasFiltradas,
                pontos,
                configConama,
              )
            }
            className="hc-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs whitespace-nowrap"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>PDF da campanha</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportarBackupJson({
                pontos,
                coletas,
                equacao,
                conama: configConama,
              })
            }
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Filtros em chips */}
      <div className="hc-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[var(--hc-border-subtle)] bg-slate-100/80 p-1 dark:bg-[#0B1F2A]">
            <button
              type="button"
              onClick={() => setAba('historico')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                aba === 'historico'
                  ? 'bg-gradient-to-r from-[#06B6D4] to-[#14B8A6] text-[#062129]'
                  : 'text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]'
              }`}
            >
              Série histórica e tabela
            </button>
            <button
              type="button"
              onClick={() => setAba('comparacao')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                aba === 'comparacao'
                  ? 'bg-gradient-to-r from-[#06B6D4] to-[#14B8A6] text-[#062129]'
                  : 'text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]'
              }`}
            >
              Comparação entre pontos
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['todos', 'Todos períodos'],
                ['manha', 'Manhã'],
                ['tarde', 'Tarde'],
                ['noite', 'Noite'],
              ] as ['todos' | PeriodoTipo, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPeriodoFiltro(val)}
                className={`min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                  periodoFiltro === val
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-[var(--hc-border-subtle)] text-[var(--hc-text-muted)] hover:border-[var(--hc-border)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-[var(--hc-text-muted)]">
            Ponto:
          </span>
          <button
            type="button"
            onClick={() => setPontoIdFiltro('todos')}
            className={`min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
              pontoIdFiltro === 'todos'
                ? 'border-teal-500 bg-teal-500/15 text-teal-800 dark:text-[#2DD4BF]'
                : 'border-[var(--hc-border-subtle)] text-[var(--hc-text-muted)]'
            }`}
          >
            Todos
          </button>
          {pontos.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPontoIdFiltro(p.id)}
              className={`min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                pontoIdFiltro === p.id
                  ? 'border-teal-500 bg-teal-500/15 text-teal-800 dark:text-[#2DD4BF]'
                  : 'border-[var(--hc-border-subtle)] text-[var(--hc-text-muted)]'
              }`}
            >
              {p.codigo} — {p.nome}
            </button>
          ))}
        </div>
      </div>

      {aba === 'historico' ? (
        <>
          {/* Gráfico ciano/teal com referência âmbar */}
          <section className="hc-card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--hc-text)]">
                  {rotuloParametro(parametroGrafico)}
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Linhas tracejadas em âmbar indicam os limites CONAMA para{' '}
                  {pontoReferenciaConama
                    ? `${pontoReferenciaConama.codigo} (${obterLimitesConama(pontoReferenciaConama.tipo_agua, configConama, pontoReferenciaConama.classe_conama_id).referencia_classe.split(' (')[0]})`
                    : 'o ponto'}.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['clorofila_a', 'Clorofila-a'],
                    ['oxigenio_dissolvido', 'OD'],
                    ['ph', 'pH'],
                    ['salinidade_psu', 'Salinidade'],
                  ] as [ParametroGrafico, string][]
                ).map(([chave, label]) => (
                  <button
                    key={chave}
                    type="button"
                    onClick={() => setParametroGrafico(chave)}
                    className={`min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
                      parametroGrafico === chave
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'border-[var(--hc-border-subtle)] text-[var(--hc-text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {serieGrafico.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--hc-border)] py-12 text-center">
                <BarChart3 className="h-8 w-8 text-cyan-500/50" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[var(--hc-text)]">
                  Sem medições para este filtro
                </p>
                <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
                  Altere o parâmetro ou registre uma nova coleta para visualizar o gráfico.
                </p>
              </div>
            ) : (
              <div className="relative overflow-x-auto">
                {pontoHover && (
                  <div className="mb-3 inline-flex items-center gap-3 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-2 text-xs">
                    <span className="font-semibold text-[var(--hc-text)]">
                      {pontoHover.ponto?.codigo} — {pontoHover.ponto?.nome}
                    </span>
                    <span className="font-mono-num text-[var(--hc-text-muted)]">
                      {formatarDataHoraPtBr(pontoHover.coleta.data_hora)}
                    </span>
                    <span className="font-mono-num font-bold text-cyan-700 dark:text-[#2DD4BF]">
                      {formatarNumeroPtBr(
                        Number(pontoHover.valor),
                        parametroGrafico === 'clorofila_a' ? 3 : 2,
                      )}
                    </span>
                  </div>
                )}

                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="h-64 w-full min-w-[560px]"
                  role="img"
                  aria-label={`Gráfico de ${rotuloParametro(parametroGrafico)}`}
                >
                  <defs>
                    <linearGradient id="hc-area-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Grade discreta */}
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padT + plotH * (1 - t);
                    const val = minVal + (maxVal - minVal) * t;
                    return (
                      <g key={t}>
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          className="text-slate-300/60 dark:text-cyan-500/15"
                          strokeWidth="1"
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-[var(--hc-text-muted)] text-[10px]"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {formatarNumeroPtBr(val, 1)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Linhas de referência CONAMA tracejadas em âmbar (#F59E0B) */}
                  {linhasReferencia.map((ref, idx) => {
                    const y = yPos(ref.valor);
                    return (
                      <g key={idx}>
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={y}
                          y2={y}
                          stroke="#F59E0B"
                          strokeWidth="1.6"
                          strokeDasharray="6 4"
                        />
                        <text
                          x={svgW - padR}
                          y={y - 6}
                          textAnchor="end"
                          fill="#F59E0B"
                          className="text-[10px] font-semibold"
                        >
                          {ref.rotulo}
                        </text>
                      </g>
                    );
                  })}

                  {/* Área e linha em ciano -> verde-água */}
                  {serieGrafico.length > 1 && (
                    <>
                      <polygon
                        fill="url(#hc-area-grad)"
                        points={`${xPos(0, serieGrafico.length)},${padT + plotH} ${serieGrafico
                          .map(
                            (item, i) =>
                              `${xPos(i, serieGrafico.length)},${yPos(Number(item.valor))}`,
                          )
                          .join(' ')} ${xPos(serieGrafico.length - 1, serieGrafico.length)},${padT + plotH}`}
                      />
                      <polyline
                        fill="none"
                        stroke="#06B6D4"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={serieGrafico
                          .map(
                            (item, i) =>
                              `${xPos(i, serieGrafico.length)},${yPos(Number(item.valor))}`,
                          )
                          .join(' ')}
                      />
                    </>
                  )}

                  {/* Pontos */}
                  {serieGrafico.map((item, i) => {
                    const cx = xPos(i, serieGrafico.length);
                    const cy = yPos(Number(item.valor));
                    const ativo = hoverIdx === i;
                    return (
                      <g
                        key={item.coleta.id}
                        onMouseEnter={() => setHoverIdx(i)}
                        onMouseLeave={() => setHoverIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={ativo ? 7.5 : 5.5}
                          fill="#14B8A6"
                          stroke="#06B6D4"
                          strokeWidth="2"
                        />
                        <text
                          x={cx}
                          y={svgH - 12}
                          textAnchor="middle"
                          className="fill-[var(--hc-text-muted)] text-[10px]"
                        >
                          {item.ponto?.codigo ?? ''} ({formatarDataCurtaPtBr(item.coleta.data_hora)})
                        </text>
                        <text
                          x={cx}
                          y={cy - 11}
                          textAnchor="middle"
                          className="fill-[var(--hc-text)] text-[10px] font-semibold"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {formatarNumeroPtBr(
                            Number(item.valor),
                            parametroGrafico === 'clorofila_a' ? 3 : 2,
                          )}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>

          {/* Tabela com cabeçalho fixo */}
          <section className="hc-card overflow-hidden">
            <div className="max-h-[460px] overflow-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-[var(--hc-border)] bg-slate-100/95 text-xs font-semibold text-[var(--hc-text-muted)] backdrop-blur-md dark:bg-[#0F2E3D]/95">
                  <tr>
                    <th className="px-4 py-3.5">Ponto / Data</th>
                    <th className="px-4 py-3.5">Campanha</th>
                    <th className="px-4 py-3.5">Temp / Sal</th>
                    <th className="px-4 py-3.5">pH / OD</th>
                    <th className="px-4 py-3.5">Clorofila-a / Trófico</th>
                    <th className="px-4 py-3.5">CONAMA</th>
                    <th className="px-4 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hc-border-subtle)]">
                  {coletasFiltradas.map((c) => {
                    const ponto = mapaPontos.get(c.ponto_id);
                    const enq = avaliarEnquadramentoConama(
                      ponto?.tipo_agua ?? 'doce',
                      c,
                      configConama,
                      ponto?.classe_conama_id,
                    );
                    const trofico = classificarEstadoTrofico(c.clorofila_a);
                    return (
                      <tr
                        key={c.id}
                        className="transition-colors hover:bg-cyan-500/5"
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[var(--hc-text)]">
                            {ponto ? `${ponto.codigo} — ${ponto.nome}` : 'Ponto'}
                          </div>
                          <div className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                            {formatarDataHoraPtBr(c.data_hora)} · {c.status}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--hc-text-muted)]">
                          <div className="text-[var(--hc-text)]">{c.campanha_nome}</div>
                          <div>
                            {c.mare} · {c.periodo}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs">
                          <div>{formatarNumeroPtBr(c.temperatura_c, 1)} °C</div>
                          <div className="text-[var(--hc-text-muted)]">
                            {formatarNumeroPtBr(c.salinidade_psu, 2)} ‰
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs">
                          <div>pH {formatarNumeroPtBr(c.ph, 2)}</div>
                          <div className="text-[var(--hc-text-muted)]">
                            OD {formatarNumeroPtBr(c.oxigenio_dissolvido, 2)} mg/L
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="font-mono-num font-bold text-cyan-700 dark:text-[#2DD4BF]">
                            {formatarNumeroPtBr(c.clorofila_a, 3)} µg/L
                          </div>
                          <div className="text-[var(--hc-text-muted)]">{trofico.rotulo}</div>
                        </td>
                        <td className="px-4 py-3">
                          <ConamaSemaforo status={enq.geral} compacto />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditarColeta(c)}
                              title="Editar coleta"
                              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--hc-text-muted)] hover:bg-cyan-500/10 hover:text-[var(--hc-text)]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoverColeta(c.id)}
                              title="Excluir coleta"
                              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-red-600 hover:bg-red-500/10 dark:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="hc-card space-y-5 p-6">
          <div>
            <h2 className="text-lg font-bold text-[var(--hc-text)]">
              Comparação Lado a Lado (Última Coleta por Ponto)
            </h2>
            <p className="text-xs text-[var(--hc-text-muted)]">
              Comparativo entre estações para salinidade, oxigênio dissolvido, pH e clorofila-a.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--hc-border)] text-xs font-semibold text-[var(--hc-text-muted)]">
                  <th className="py-3 pr-4">Parâmetro</th>
                  {pontos.map((p) => (
                    <th key={p.id} className="px-4 py-3">
                      <div className="text-[var(--hc-text)]">
                        {p.codigo} — {p.nome}
                      </div>
                      <div className="font-normal text-[var(--hc-text-muted)]">
                        {obterLimitesConama(
                          p.tipo_agua,
                          configConama,
                          p.classe_conama_id,
                        ).referencia_classe.split(' (')[0] || rotuloTipoAgua(p.tipo_agua)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hc-border-subtle)]">
                {(
                  [
                    ['Clorofila-a (µg/L)', (c: ColetaCampo) => formatarNumeroPtBr(c.clorofila_a, 3)],
                    ['Estado trófico', (c: ColetaCampo) => classificarEstadoTrofico(c.clorofila_a).rotulo],
                    ['pH', (c: ColetaCampo) => formatarNumeroPtBr(c.ph, 2)],
                    ['Oxigênio Dissolvido (mg/L)', (c: ColetaCampo) => formatarNumeroPtBr(c.oxigenio_dissolvido, 2)],
                    ['Saturação O₂ (%)', (c: ColetaCampo) => formatarNumeroPtBr(c.saturacao_o2, 1)],
                    ['Salinidade (‰)', (c: ColetaCampo) => formatarNumeroPtBr(c.salinidade_psu, 2)],
                    ['Temperatura (°C)', (c: ColetaCampo) => formatarNumeroPtBr(c.temperatura_c, 1)],
                    ['Condutividade (µS/cm)', (c: ColetaCampo) => formatarNumeroPtBr(c.condutividade_us_cm, 0)],
                    ['Secchi (m)', (c: ColetaCampo) => formatarNumeroPtBr(c.secchi_m, 2)],
                  ] as [string, (c: ColetaCampo) => string][]
                ).map(([rotulo, getter]) => (
                  <tr key={rotulo}>
                    <td className="py-3 pr-4 font-medium text-[var(--hc-text-muted)]">
                      {rotulo}
                    </td>
                    {pontos.map((p) => {
                      const ult = coletasFiltradas.find((c) => c.ponto_id === p.id);
                      return (
                        <td
                          key={p.id}
                          className="px-4 py-3 font-mono-num text-[var(--hc-text)]"
                        >
                          {ult ? getter(ult) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="py-3 pr-4 font-medium text-[var(--hc-text-muted)]">
                    Enquadramento CONAMA 357/2005
                  </td>
                  {pontos.map((p) => {
                    const ult = coletasFiltradas.find((c) => c.ponto_id === p.id);
                    if (!ult) {
                      return (
                        <td key={p.id} className="px-4 py-3 text-xs text-[var(--hc-text-muted)]">
                          Sem coleta
                        </td>
                      );
                    }
                    const enq = avaliarEnquadramentoConama(
                      p.tipo_agua,
                      ult,
                      configConama,
                      p.classe_conama_id,
                    );
                    return (
                      <td key={p.id} className="px-4 py-3">
                        <ConamaSemaforo status={enq.geral} compacto />
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
