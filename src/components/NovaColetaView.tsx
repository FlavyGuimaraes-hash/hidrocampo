import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AVISO_RESOLUCAO_VIGENTE,
  avaliarEnquadramentoConama,
  rotuloTipoAgua,
} from '../core/conama';
import {
  formatarDataHoraPtBr,
  formatarNumeroPtBr,
  parseNumeroPtBr,
  toDatetimeLocalValue,
} from '../core/formatters';
import {
  ColetaCampo,
  ConfiguracaoConama,
  MareTipo,
  PeriodoTipo,
  PontoMonitoramento,
  StatusColeta,
} from '../types/hidrocampo';
import { gerarUuid } from '../services/dataRepository';
import { comprimirImagemCampo } from '../utils/imagem';
import { CampoMedicao } from './CampoMedicao';
import { ConamaSemaforo } from './ConamaSemaforo';

interface NovaColetaViewProps {
  pontos: PontoMonitoramento[];
  coletaEdicao: ColetaCampo | null;
  pontoInicialId?: string | null;
  configConama: ConfiguracaoConama;
  onSalvarColeta: (coleta: ColetaCampo) => void;
  onCancelarEdicao: () => void;
  onIrParaClorofilaComColeta: (coleta: ColetaCampo) => void;
}

const ETAPAS = [
  'Ponto e contexto',
  'Parâmetros de campo',
  'Clorofila-a',
  'Fotos e observações',
  'Revisão',
];

export function NovaColetaView({
  pontos,
  coletaEdicao,
  pontoInicialId,
  configConama,
  onSalvarColeta,
  onCancelarEdicao,
  onIrParaClorofilaComColeta,
}: NovaColetaViewProps) {
  const [etapa, setEtapa] = useState(0);
  const [pontoId, setPontoId] = useState(
    coletaEdicao?.ponto_id ?? pontoInicialId ?? pontos[0]?.id ?? '',
  );
  const [campanhaNome, setCampanhaNome] = useState(
    coletaEdicao?.campanha_nome ??
      `Campanha ${new Date().toLocaleDateString('pt-BR')}`,
  );
  const [dataHora, setDataHora] = useState(
    coletaEdicao
      ? toDatetimeLocalValue(coletaEdicao.data_hora)
      : toDatetimeLocalValue(new Date().toISOString()),
  );
  const [mare, setMare] = useState<MareTipo>(coletaEdicao?.mare ?? 'vazante');
  const [periodo, setPeriodo] = useState<PeriodoTipo>(
    coletaEdicao?.periodo ?? 'manha',
  );
  const [observacoes, setObservacoes] = useState(coletaEdicao?.observacoes ?? '');
  const [fotos, setFotos] = useState<string[]>(coletaEdicao?.fotos_base64 ?? []);

  const [tempStr, setTempStr] = useState(
    coletaEdicao?.temperatura_c != null
      ? formatarNumeroPtBr(coletaEdicao.temperatura_c, 1)
      : '',
  );
  const [salStr, setSalStr] = useState(
    coletaEdicao?.salinidade_psu != null
      ? formatarNumeroPtBr(coletaEdicao.salinidade_psu, 2)
      : '',
  );
  const [phStr, setPhStr] = useState(
    coletaEdicao?.ph != null ? formatarNumeroPtBr(coletaEdicao.ph, 2) : '',
  );
  const [odStr, setOdStr] = useState(
    coletaEdicao?.oxigenio_dissolvido != null
      ? formatarNumeroPtBr(coletaEdicao.oxigenio_dissolvido, 2)
      : '',
  );
  const [satStr, setSatStr] = useState(
    coletaEdicao?.saturacao_o2 != null
      ? formatarNumeroPtBr(coletaEdicao.saturacao_o2, 1)
      : '',
  );
  const [condStr, setCondStr] = useState(
    coletaEdicao?.condutividade_us_cm != null
      ? formatarNumeroPtBr(coletaEdicao.condutividade_us_cm, 0)
      : '',
  );
  const [secchiStr, setSecchiStr] = useState(
    coletaEdicao?.secchi_m != null
      ? formatarNumeroPtBr(coletaEdicao.secchi_m, 2)
      : '',
  );
  const [clorofilaStr, setClorofilaStr] = useState(
    coletaEdicao?.clorofila_a != null
      ? formatarNumeroPtBr(coletaEdicao.clorofila_a, 3)
      : '',
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [comprimindoFoto, setComprimindoFoto] = useState(false);

  useEffect(() => {
    if (pontoInicialId) setPontoId(pontoInicialId);
  }, [pontoInicialId]);

  useEffect(() => {
    if (!coletaEdicao) return;
    setPontoId(coletaEdicao.ponto_id);
    setCampanhaNome(coletaEdicao.campanha_nome);
    setDataHora(toDatetimeLocalValue(coletaEdicao.data_hora));
    setMare(coletaEdicao.mare);
    setPeriodo(coletaEdicao.periodo);
    setObservacoes(coletaEdicao.observacoes);
    setFotos(coletaEdicao.fotos_base64);
    setTempStr(
      coletaEdicao.temperatura_c != null
        ? formatarNumeroPtBr(coletaEdicao.temperatura_c, 1)
        : '',
    );
    setSalStr(
      coletaEdicao.salinidade_psu != null
        ? formatarNumeroPtBr(coletaEdicao.salinidade_psu, 2)
        : '',
    );
    setPhStr(
      coletaEdicao.ph != null ? formatarNumeroPtBr(coletaEdicao.ph, 2) : '',
    );
    setOdStr(
      coletaEdicao.oxigenio_dissolvido != null
        ? formatarNumeroPtBr(coletaEdicao.oxigenio_dissolvido, 2)
        : '',
    );
    setSatStr(
      coletaEdicao.saturacao_o2 != null
        ? formatarNumeroPtBr(coletaEdicao.saturacao_o2, 1)
        : '',
    );
    setCondStr(
      coletaEdicao.condutividade_us_cm != null
        ? formatarNumeroPtBr(coletaEdicao.condutividade_us_cm, 0)
        : '',
    );
    setSecchiStr(
      coletaEdicao.secchi_m != null
        ? formatarNumeroPtBr(coletaEdicao.secchi_m, 2)
        : '',
    );
    setClorofilaStr(
      coletaEdicao.clorofila_a != null
        ? formatarNumeroPtBr(coletaEdicao.clorofila_a, 3)
        : '',
    );
  }, [coletaEdicao]);

  const pontoAtual = pontos.find((p) => p.id === pontoId) ?? pontos[0];

  const construirObjeto = (status: StatusColeta): ColetaCampo => {
    const dtIso = dataHora
      ? new Date(dataHora).toISOString()
      : new Date().toISOString();

    return {
      id: coletaEdicao?.id ?? gerarUuid(),
      ponto_id: pontoAtual?.id ?? pontoId,
      campanha_nome: campanhaNome.trim() || 'Campanha de campo',
      data_hora: dtIso,
      mare,
      periodo,
      status,
      observacoes: observacoes.trim(),
      fotos_base64: fotos,
      temperatura_c: parseNumeroPtBr(tempStr),
      salinidade_psu: parseNumeroPtBr(salStr),
      ph: parseNumeroPtBr(phStr),
      oxigenio_dissolvido: parseNumeroPtBr(odStr),
      saturacao_o2: parseNumeroPtBr(satStr),
      condutividade_us_cm: parseNumeroPtBr(condStr),
      secchi_m: parseNumeroPtBr(secchiStr),
      a630: coletaEdicao?.a630 ?? null,
      a645: coletaEdicao?.a645 ?? null,
      a665: coletaEdicao?.a665 ?? null,
      a750: coletaEdicao?.a750 ?? null,
      v1_ml: coletaEdicao?.v1_ml ?? 10,
      v2_l: coletaEdicao?.v2_l ?? 0.25,
      caminho_optico: coletaEdicao?.caminho_optico ?? 1,
      clorofila_a: parseNumeroPtBr(clorofilaStr),
      atualizado_em: new Date().toISOString(),
    };
  };

  const handleSalvar = (status: StatusColeta) => {
    const obj = construirObjeto(status);
    onSalvarColeta(obj);
    setFeedback(
      status === 'parcial'
        ? 'Coleta parcial salva localmente. Você pode concluir os dados depois.'
        : 'Coleta finalizada e registrada localmente.',
    );
  };

  const handleAdicionarFotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setComprimindoFoto(true);
    try {
      const novas: string[] = [];
      for (const file of Array.from(files)) {
        const comprimida = await comprimirImagemCampo(file, 1280, 0.78);
        novas.push(comprimida);
      }
      setFotos((prev) => [...prev, ...novas]);
    } catch {
      setFeedback('Não foi possível processar uma das imagens selecionadas.');
    } finally {
      setComprimindoFoto(false);
      e.target.value = '';
    }
  };

  const previewConama = pontoAtual
    ? avaliarEnquadramentoConama(
        pontoAtual.tipo_agua,
        {
          ph: parseNumeroPtBr(phStr),
          oxigenio_dissolvido: parseNumeroPtBr(odStr),
          salinidade_psu: parseNumeroPtBr(salStr),
          clorofila_a: parseNumeroPtBr(clorofilaStr),
        },
        configConama,
        pontoAtual.classe_conama_id,
      )
    : null;

  const statusDe = (param: 'ph' | 'oxigenio_dissolvido' | 'salinidade' | 'clorofila_a') =>
    previewConama?.itens.find((i) => i.parametro === param)?.status;

  const progressoPct = ((etapa + 1) / ETAPAS.length) * 100;

  return (
    <div className="space-y-6">
      {/* Barra de progresso e Stepper */}
      <div className="hc-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[var(--hc-text)]">
              {coletaEdicao ? 'Editar Coleta de Campo' : 'Nova Coleta de Campo'}
            </h1>
            <p className="text-xs text-[var(--hc-text-muted)]">
              Etapa {etapa + 1} de {ETAPAS.length}: {ETAPAS[etapa]}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {coletaEdicao && (
              <button
                type="button"
                onClick={onCancelarEdicao}
                className="hc-btn-secondary min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-medium"
              >
                Limpar edição
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSalvar('parcial')}
              className="hc-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
            >
              <Save className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
              <span>Salvar parcial</span>
            </button>
          </div>
        </div>

        {/* Barra de progresso */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] to-[#14B8A6] transition-all duration-200"
            style={{ width: `${progressoPct}%` }}
          />
        </div>

        {/* Etapas clicáveis */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ETAPAS.map((titulo, idx) => {
            const ativa = idx === etapa;
            const concluida = idx < etapa;
            return (
              <button
                key={titulo}
                type="button"
                onClick={() => setEtapa(idx)}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  ativa
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : concluida
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--hc-border-subtle)] text-[var(--hc-text-muted)] hover:border-[var(--hc-border)]'
                }`}
              >
                <span className="font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px]">
                  {idx + 1}
                </span>
                <span className="truncate">{titulo}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/12 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Conteúdo da etapa */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="hc-card p-6 lg:col-span-8">
          {etapa === 0 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[var(--hc-text)]">
                1. Ponto e contexto da coleta
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                    Ponto de monitoramento
                  </label>
                  <select
                    value={pontoId}
                    onChange={(e) => setPontoId(e.target.value)}
                    className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                  >
                    {pontos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.codigo} — {p.nome} ({rotuloTipoAgua(p.tipo_agua)})
                      </option>
                    ))}
                  </select>
                </div>

                <CampoMedicao
                  rotulo="Nome da campanha"
                  valor={campanhaNome}
                  onChange={setCampanhaNome}
                  placeholder="Campanha 15/10/2026"
                  inputMode="text"
                />

                <CampoMedicao
                  rotulo="Data e hora"
                  valor={dataHora}
                  onChange={setDataHora}
                  type="datetime-local"
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Maré
                    </label>
                    <select
                      value={mare}
                      onChange={(e) => setMare(e.target.value as MareTipo)}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    >
                      <option value="enchente">Enchente</option>
                      <option value="vazante">Vazante</option>
                      <option value="preamar">Preamar</option>
                      <option value="baixa_mar">Baixa-mar</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Período
                    </label>
                    <select
                      value={periodo}
                      onChange={(e) => setPeriodo(e.target.value as PeriodoTipo)}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    >
                      <option value="manha">Manhã</option>
                      <option value="tarde">Tarde</option>
                      <option value="noite">Noite</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {etapa === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--hc-text)]">
                  2. Parâmetros de campo
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Validação em tempo real segundo os limites configurados para{' '}
                  {previewConama?.referencia_classe ??
                    (pontoAtual ? rotuloTipoAgua(pontoAtual.tipo_agua) : 'este ponto')}.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <CampoMedicao
                  rotulo="Temperatura da água"
                  valor={tempStr}
                  onChange={setTempStr}
                  unidade="°C"
                  placeholder="28,4"
                />
                <CampoMedicao
                  rotulo="Salinidade"
                  valor={salStr}
                  onChange={setSalStr}
                  unidade="‰"
                  placeholder="0,20"
                  rightFeedback={
                    salStr && statusDe('salinidade') ? (
                      <ConamaSemaforo status={statusDe('salinidade')!} compacto />
                    ) : null
                  }
                />
                <CampoMedicao
                  rotulo="pH"
                  valor={phStr}
                  onChange={setPhStr}
                  unidade="pH"
                  placeholder="7,10"
                  rightFeedback={
                    phStr && statusDe('ph') ? (
                      <ConamaSemaforo status={statusDe('ph')!} compacto />
                    ) : null
                  }
                />
                <CampoMedicao
                  rotulo="Oxigênio Dissolvido (OD)"
                  valor={odStr}
                  onChange={setOdStr}
                  unidade="mg/L"
                  placeholder="5,80"
                  rightFeedback={
                    odStr && statusDe('oxigenio_dissolvido') ? (
                      <ConamaSemaforo status={statusDe('oxigenio_dissolvido')!} compacto />
                    ) : null
                  }
                />
                <CampoMedicao
                  rotulo="Saturação de O₂"
                  valor={satStr}
                  onChange={setSatStr}
                  unidade="%"
                  placeholder="74,6"
                />
                <CampoMedicao
                  rotulo="Condutividade elétrica"
                  valor={condStr}
                  onChange={setCondStr}
                  unidade="µS/cm"
                  placeholder="390"
                />
                <CampoMedicao
                  rotulo="Disco de Secchi"
                  valor={secchiStr}
                  onChange={setSecchiStr}
                  unidade="m"
                  placeholder="0,85"
                />
              </div>
            </div>
          )}

          {etapa === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--hc-text)]">
                  3. Clorofila-a (opcional)
                </h2>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Informe o resultado se já estiver disponível ou salve a coleta e abra a
                  calculadora espectrofotométrica.
                </p>
              </div>

              <CampoMedicao
                rotulo="Concentração de Clorofila-a"
                valor={clorofilaStr}
                onChange={setClorofilaStr}
                unidade="µg/L"
                placeholder="0,974"
                rightFeedback={
                  clorofilaStr && statusDe('clorofila_a') ? (
                    <ConamaSemaforo status={statusDe('clorofila_a')!} compacto />
                  ) : null
                }
              />

              <button
                type="button"
                onClick={() => {
                  const obj = construirObjeto('parcial');
                  onSalvarColeta(obj);
                  onIrParaClorofilaComColeta(obj);
                }}
                className="hc-btn-secondary min-h-[46px] w-full rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                Salvar parcial e abrir Calculadora de Clorofila-a
              </button>
            </div>
          )}

          {etapa === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--hc-text)]">
                    4. Fotos e observações
                  </h2>
                  <p className="text-xs text-[var(--hc-text-muted)]">
                    Imagens comprimidas automaticamente para até 1280 px.
                  </p>
                </div>
                <label className="hc-btn-secondary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold">
                  <Camera className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  <span>{comprimindoFoto ? 'Comprimindo...' : 'Anexar / Tirar foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handleAdicionarFotos}
                    className="hidden"
                  />
                </label>
              </div>

              {fotos.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {fotos.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative overflow-hidden rounded-xl border border-[var(--hc-border)]"
                    >
                      <img
                        src={src}
                        alt={`Registro de campo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-28 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setFotos((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remover foto"
                        className="absolute right-1.5 top-1.5 rounded-lg bg-black/75 p-1.5 text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                  Observações de campo
                </label>
                <textarea
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  rows={4}
                  placeholder="Condições climáticas, turbidez aparente, presença de embarcações ou macrófitas..."
                  className="w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                />
              </div>
            </div>
          )}

          {etapa === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[var(--hc-text)]">
                5. Revisão e gravação
              </h2>

              <div className="grid gap-3 rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-4 text-sm dark:bg-[#0B1F2A]/60 sm:grid-cols-2">
                <div>
                  <span className="text-xs text-[var(--hc-text-muted)]">Ponto</span>
                  <div className="font-semibold">
                    {pontoAtual ? `${pontoAtual.codigo} — ${pontoAtual.nome}` : '—'}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[var(--hc-text-muted)]">Data/hora</span>
                  <div className="font-mono-num">
                    {dataHora ? formatarDataHoraPtBr(new Date(dataHora).toISOString()) : '—'}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[var(--hc-text-muted)]">Campanha</span>
                  <div>{campanhaNome || '—'}</div>
                </div>
                <div>
                  <span className="text-xs text-[var(--hc-text-muted)]">Maré / Período</span>
                  <div>
                    {mare} · {periodo}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[var(--hc-text-muted)]">Fotos anexadas</span>
                  <div className="font-mono-num">{fotos.length}</div>
                </div>
                <div>
                  <span className="text-xs text-[var(--hc-text-muted)]">Clorofila-a</span>
                  <div className="font-mono-num font-bold text-cyan-700 dark:text-[#2DD4BF]">
                    {clorofilaStr || '—'} µg/L
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleSalvar('parcial')}
                  className="hc-btn-secondary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold whitespace-nowrap"
                >
                  <Save className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  <span>Salvar coleta parcial</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSalvar('concluida')}
                  className="hc-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm whitespace-nowrap"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Finalizar coleta</span>
                </button>
              </div>
            </div>
          )}

          {/* Navegação entre etapas */}
          <div className="mt-6 flex items-center justify-between border-t border-[var(--hc-border-subtle)] pt-4">
            <button
              type="button"
              disabled={etapa === 0}
              onClick={() => setEtapa((e) => Math.max(0, e - 1))}
              className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Anterior</span>
            </button>

            {etapa < ETAPAS.length - 1 && (
              <button
                type="button"
                onClick={() => setEtapa((e) => Math.min(ETAPAS.length - 1, e + 1))}
                className="hc-btn-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 py-2 text-sm"
              >
                <span>Próxima etapa</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Painel lateral CONAMA ao vivo */}
        <aside className="hc-card p-5 lg:col-span-4">
          <h2 className="text-base font-bold text-[var(--hc-text)]">
            Semáforo CONAMA 357/2005
          </h2>
          {previewConama && (
            <div className="mt-3 space-y-4">
              <div className="text-xs text-[var(--hc-text-muted)]">
                {previewConama.referencia_classe}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-3 dark:bg-[#0B1F2A]/60">
                <span className="text-xs font-medium text-[var(--hc-text-muted)]">
                  Resultado geral
                </span>
                <ConamaSemaforo status={previewConama.geral} />
              </div>

              <div className="divide-y divide-[var(--hc-border-subtle)]">
                {previewConama.itens.map((item) => (
                  <div
                    key={item.parametro}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--hc-text)]">
                        {item.rotulo}
                      </div>
                      <div className="text-[11px] text-[var(--hc-text-muted)]">
                        {item.criterio_texto}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="mb-1 font-mono-num text-xs font-bold text-[var(--hc-text)]">
                        {formatarNumeroPtBr(
                          item.valor,
                          item.parametro === 'clorofila_a' ? 3 : 2,
                        )}{' '}
                        {item.unidade}
                      </div>
                      <ConamaSemaforo status={item.status} compacto />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="mt-4 text-[11px] leading-relaxed text-[var(--hc-text-muted)]">
            {AVISO_RESOLUCAO_VIGENTE}
          </p>
        </aside>
      </div>
    </div>
  );
}
