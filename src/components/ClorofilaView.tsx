import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { calcularClorofilaA } from '../core/clorofila';
import { avaliarEnquadramentoConama } from '../core/conama';
import {
  formatarDataHoraPtBr,
  formatarNumeroPtBr,
  parseNumeroPtBr,
} from '../core/formatters';
import { classificarEstadoTrofico } from '../core/trofico';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PontoMonitoramento,
} from '../types/hidrocampo';
import { AnimatedNumber } from './AnimatedNumber';
import { CampoMedicao } from './CampoMedicao';
import { ConamaSemaforo } from './ConamaSemaforo';

interface ClorofilaViewProps {
  equacao: EquacaoClorofilaConfig;
  coletas: ColetaCampo[];
  pontos: PontoMonitoramento[];
  configConama: ConfiguracaoConama;
  coletaAlvoId?: string | null;
  onVincularColeta: (coleta: ColetaCampo) => void;
}

export function ClorofilaView({
  equacao,
  coletas,
  pontos,
  configConama,
  coletaAlvoId,
  onVincularColeta,
}: ClorofilaViewProps) {
  const [a630Str, setA630Str] = useState('0,014');
  const [a645Str, setA645Str] = useState('0,010');
  const [a665Str, setA665Str] = useState('0,004');
  const [a750Str, setA750Str] = useState('0,007');
  const [v1Str, setV1Str] = useState('10');
  const [v2Str, setV2Str] = useState('0,25');
  const [lStr, setLStr] = useState('1');

  const [passoAPassoAberto, setPassoAPassoAberto] = useState(true);
  const [coletaSelecionadaId, setColetaSelecionadaId] = useState(
    coletaAlvoId ?? coletas[0]?.id ?? '',
  );
  const [mensagemVinculo, setMensagemVinculo] = useState<string | null>(null);

  const carregarExemploP1 = () => {
    setA630Str('0,014');
    setA645Str('0,010');
    setA665Str('0,004');
    setA750Str('0,007');
    setV1Str('10');
    setV2Str('0,25');
    setLStr('1');
  };

  const carregarExemploP2 = () => {
    setA630Str('0,011');
    setA645Str('0,014');
    setA665Str('0,008');
    setA750Str('0,010');
    setV1Str('10');
    setV2Str('0,25');
    setLStr('1');
  };

  const entrada = {
    a630: parseNumeroPtBr(a630Str) ?? 0,
    a645: parseNumeroPtBr(a645Str) ?? 0,
    a665: parseNumeroPtBr(a665Str) ?? 0,
    a750: parseNumeroPtBr(a750Str) ?? 0,
    v1_ml: parseNumeroPtBr(v1Str) ?? 0,
    v2_l: parseNumeroPtBr(v2Str) ?? 0,
    caminho_optico: parseNumeroPtBr(lStr) ?? 0,
  };

  const resultado = calcularClorofilaA(entrada, equacao);
  const trofico = classificarEstadoTrofico(
    resultado.valido ? resultado.clorofila_final_ug_l : null,
  );

  const coletaSelecionada = coletas.find((c) => c.id === coletaSelecionadaId);
  const pontoSelecionado = pontos.find((p) => p.id === coletaSelecionada?.ponto_id);
  const enqPreview =
    pontoSelecionado && resultado.valido
      ? avaliarEnquadramentoConama(
          pontoSelecionado.tipo_agua,
          {
            ph: coletaSelecionada?.ph ?? null,
            oxigenio_dissolvido: coletaSelecionada?.oxigenio_dissolvido ?? null,
            salinidade_psu: coletaSelecionada?.salinidade_psu ?? null,
            clorofila_a: resultado.clorofila_final_ug_l,
          },
          configConama,
          pontoSelecionado.classe_conama_id,
        )
      : null;

  const aplicarNaColeta = () => {
    if (!coletaSelecionada || !resultado.valido) return;
    onVincularColeta({
      ...coletaSelecionada,
      a630: entrada.a630,
      a645: entrada.a645,
      a665: entrada.a665,
      a750: entrada.a750,
      v1_ml: entrada.v1_ml,
      v2_l: entrada.v2_l,
      caminho_optico: entrada.caminho_optico,
      clorofila_a: Number(resultado.clorofila_final_ug_l.toFixed(3)),
      atualizado_em: new Date().toISOString(),
    });
    setMensagemVinculo(
      `Clorofila-a (${formatarNumeroPtBr(resultado.clorofila_final_ug_l, 3)} µg/L) salva na coleta selecionada.`,
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Coluna 1: Entradas */}
      <div className="hc-card space-y-5 p-6 lg:col-span-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-[var(--hc-text)]">
            Calculadora de Clorofila-a
          </h1>
          <p className="font-mono-num text-xs text-[var(--hc-text-muted)]">
            Cl-a (µg/L) = [{formatarNumeroPtBr(equacao.coef_665, 2)}·A665 − (
            {formatarNumeroPtBr(equacao.coef_645, 2)}·A645 +{' '}
            {formatarNumeroPtBr(equacao.coef_630, 2)}·A630 +{' '}
            {formatarNumeroPtBr(equacao.coef_750, 2)}·A750)] × V1 / (V2 · L)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={carregarExemploP1}
            className="hc-btn-secondary min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Exemplo P1 (≈ 0,974 µg/L)
          </button>
          <button
            type="button"
            onClick={carregarExemploP2}
            className="hc-btn-secondary min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Exemplo P2 (≈ 2,517 µg/L)
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CampoMedicao
            rotulo="A630 (absorbância 630 nm)"
            valor={a630Str}
            onChange={setA630Str}
            unidade="abs"
          />
          <CampoMedicao
            rotulo="A645 (absorbância 645 nm)"
            valor={a645Str}
            onChange={setA645Str}
            unidade="abs"
          />
          <CampoMedicao
            rotulo="A665 (absorbância 665 nm)"
            valor={a665Str}
            onChange={setA665Str}
            unidade="abs"
          />
          <CampoMedicao
            rotulo="A750 (turbidez 750 nm)"
            valor={a750Str}
            onChange={setA750Str}
            unidade="abs"
          />
          <CampoMedicao
            rotulo="V1 — Volume do extrato"
            valor={v1Str}
            onChange={setV1Str}
            unidade="mL"
          />
          <CampoMedicao
            rotulo="V2 — Volume filtrado"
            valor={v2Str}
            onChange={setV2Str}
            unidade="L"
          />
          <div className="sm:col-span-2">
            <CampoMedicao
              rotulo="L — Caminho óptico da cubeta"
              valor={lStr}
              onChange={setLStr}
              unidade="cm"
            />
          </div>
        </div>
      </div>

      {/* Coluna 2: Resultado em destaque, passo a passo recolhível e enquadramento */}
      <div className="space-y-5 lg:col-span-6">
        <div className="hc-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[var(--hc-text-muted)]">
                Concentração calculada de Clorofila-a
              </div>
              {!resultado.valido ? (
                <p className="mt-3 text-sm text-red-500">{resultado.erro}</p>
              ) : (
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-mono-num text-4xl font-bold text-cyan-600 dark:text-[#2DD4BF] sm:text-5xl">
                    <AnimatedNumber valor={resultado.clorofila_final_ug_l} casasDecimais={3} />
                  </span>
                  <span className="font-mono-num text-sm text-[var(--hc-text-muted)]">
                    µg/L
                  </span>
                </div>
              )}
            </div>

            {enqPreview && (
              <div className="space-y-1 text-right">
                <div className="text-[11px] text-[var(--hc-text-muted)]">
                  CONAMA ({pontoSelecionado?.codigo})
                </div>
                <ConamaSemaforo status={enqPreview.geral} />
              </div>
            )}
          </div>

          {resultado.valido && (
            <>
              <div className="mt-4 rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-3.5 dark:bg-[#0B1F2A]/60">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--hc-text)]">
                    Estado trófico: {trofico.rotulo}
                  </span>
                  <span className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                    {trofico.faixa}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
                  {trofico.descricao}
                </p>
              </div>

              {resultado.resultado_negativo && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/12 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                  <div>
                    <strong>
                      Resultado bruto negativo ({formatarNumeroPtBr(resultado.clorofila_bruta_ug_l, 3)} µg/L):
                    </strong>{' '}
                    a absorbância de turbidez (A750) superou o sinal líquido em 665 nm. Valor
                    reportado ajustado para 0,000 µg/L.
                  </div>
                </div>
              )}

              {/* Passo a passo recolhível */}
              <div className="mt-4 rounded-xl border border-[var(--hc-border-subtle)]">
                <button
                  type="button"
                  onClick={() => setPassoAPassoAberto((v) => !v)}
                  className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[var(--hc-text)]"
                >
                  <span>Passo a passo do cálculo</span>
                  {passoAPassoAberto ? (
                    <ChevronUp className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  )}
                </button>

                {passoAPassoAberto && (
                  <div className="space-y-2 border-t border-[var(--hc-border-subtle)] p-4 text-xs">
                    <div className="flex justify-between font-mono-num text-[var(--hc-text-muted)]">
                      <span>1. {formatarNumeroPtBr(equacao.coef_665, 2)} · A665</span>
                      <span>{formatarNumeroPtBr(resultado.termo_665, 5)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num text-[var(--hc-text-muted)]">
                      <span>2. {formatarNumeroPtBr(equacao.coef_645, 2)} · A645</span>
                      <span>{formatarNumeroPtBr(resultado.termo_645, 5)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num text-[var(--hc-text-muted)]">
                      <span>3. {formatarNumeroPtBr(equacao.coef_630, 2)} · A630</span>
                      <span>{formatarNumeroPtBr(resultado.termo_630, 5)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num text-[var(--hc-text-muted)]">
                      <span>4. {formatarNumeroPtBr(equacao.coef_750, 2)} · A750</span>
                      <span>{formatarNumeroPtBr(resultado.termo_750, 5)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--hc-border-subtle)] pt-2 font-mono-num font-semibold text-[var(--hc-text)]">
                      <span>5. Diferença líquida</span>
                      <span>{formatarNumeroPtBr(resultado.diferenca_absorbancia, 5)}</span>
                    </div>
                    <div className="flex justify-between font-mono-num text-[var(--hc-text-muted)]">
                      <span>6. Fator V1 / (V2 · L)</span>
                      <span>× {formatarNumeroPtBr(resultado.fator_volume, 2)}</span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Enquadramento e vínculo */}
        <div className="hc-card space-y-4 p-6">
          <h2 className="text-base font-bold text-[var(--hc-text)]">
            Vincular resultado à coleta
          </h2>
          <select
            value={coletaSelecionadaId}
            onChange={(e) => {
              setColetaSelecionadaId(e.target.value);
              setMensagemVinculo(null);
            }}
            className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
          >
            {coletas.map((c) => {
              const pt = pontos.find((p) => p.id === c.ponto_id);
              return (
                <option key={c.id} value={c.id}>
                  {pt?.codigo ?? '?'} — {formatarDataHoraPtBr(c.data_hora)} ({c.status})
                </option>
              );
            })}
          </select>

          <button
            type="button"
            disabled={!coletaSelecionada || !resultado.valido}
            onClick={aplicarNaColeta}
            className="hc-btn-primary min-h-[46px] w-full rounded-xl px-4 py-2.5 text-sm disabled:opacity-50"
          >
            Salvar resultado nesta coleta
          </button>

          {mensagemVinculo && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {mensagemVinculo}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
