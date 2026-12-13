import {
  ChevronRight,
  FlaskConical,
  LocateFixed,
  MapPin,
  Moon,
  Pencil,
  Plus,
  PlusCircle,
  Sun,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AVISO_RESOLUCAO_VIGENTE,
  avaliarEnquadramentoConama,
  obterLimitesConama,
  rotuloTipoAgua,
} from '../core/conama';
import {
  formatarCoordenada,
  formatarDataCurtaPtBr,
  formatarDataHoraPtBr,
  formatarNumeroPtBr,
  parseNumeroPtBr,
} from '../core/formatters';
import { classificarEstadoTrofico } from '../core/trofico';
import {
  StatusSincronizacao,
  gerarUuid,
} from '../services/dataRepository';
import {
  ColetaCampo,
  ConfiguracaoConama,
  PontoMonitoramento,
  TipoAgua,
} from '../types/hidrocampo';
import { AnimatedNumber } from './AnimatedNumber';
import { CampoMedicao } from './CampoMedicao';
import { ConamaSemaforo } from './ConamaSemaforo';
import { StatusSync } from './StatusSync';

interface InicioViewProps {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  configConama: ConfiguracaoConama;
  temaEscuro: boolean;
  statusSync?: StatusSincronizacao;
  pendenciasSync?: number;
  onAlternarTema: () => void;
  onSalvarPonto: (ponto: PontoMonitoramento) => void;
  onRemoverPonto: (id: string) => void;
  onIrParaNovaColeta: (pontoId?: string) => void;
  onIrParaCalculadora: () => void;
  onIrParaMapa: () => void;
  onIrParaHistorico: (pontoId?: string) => void;
}

function MiniSparkline({ valores, cor }: { valores: number[]; cor: string }) {
  if (valores.length < 2) return null;
  const w = 78;
  const h = 24;
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const span = max - min || 1;
  const pts = valores
    .map((v, i) => {
      const x = (i / (valores.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="shrink-0">
      <polyline
        fill="none"
        stroke={cor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export function InicioView({
  pontos,
  coletas,
  configConama,
  temaEscuro,
  statusSync,
  pendenciasSync,
  onAlternarTema,
  onSalvarPonto,
  onRemoverPonto,
  onIrParaNovaColeta,
  onIrParaCalculadora,
  onIrParaMapa,
  onIrParaHistorico,
}: InicioViewProps) {
  const [modalPontoAberto, setModalPontoAberto] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [latStr, setLatStr] = useState('');
  const [lonStr, setLonStr] = useState('');
  const [tipoAgua, setTipoAgua] = useState<TipoAgua>('doce');
  const [classeConamaId, setClasseConamaId] = useState<string>('');
  const [gpsMensagem, setGpsMensagem] = useState<string | null>(null);
  const [carregandoGps, setCarregandoGps] = useState(false);

  const abrirNovoPonto = () => {
    setEditId(null);
    setCodigo(`P${pontos.length + 1}`);
    setNome('');
    setDescricao('');
    setLatStr('');
    setLonStr('');
    setTipoAgua('doce');
    setClasseConamaId('');
    setGpsMensagem(null);
    setModalPontoAberto(true);
  };

  const abrirEditarPonto = (p: PontoMonitoramento) => {
    setEditId(p.id);
    setCodigo(p.codigo);
    setNome(p.nome);
    setDescricao(p.descricao);
    setLatStr(formatarNumeroPtBr(p.latitude, 4));
    setLonStr(formatarNumeroPtBr(p.longitude, 4));
    setTipoAgua(p.tipo_agua);
    setClasseConamaId(p.classe_conama_id ?? '');
    setGpsMensagem(null);
    setModalPontoAberto(true);
  };

  const capturarGps = () => {
    if (!navigator.geolocation) {
      setGpsMensagem('Geolocalização não disponível neste navegador.');
      return;
    }
    setCarregandoGps(true);
    setGpsMensagem(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatStr(formatarNumeroPtBr(pos.coords.latitude, 4));
        setLonStr(formatarNumeroPtBr(pos.coords.longitude, 4));
        setGpsMensagem(
          `Coordenadas obtidas (precisão ±${Math.round(pos.coords.accuracy)} m).`,
        );
        setCarregandoGps(false);
      },
      (err) => {
        setGpsMensagem(`Não foi possível obter GPS: ${err.message}`);
        setCarregandoGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const confirmarPonto = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseNumeroPtBr(latStr);
    const lon = parseNumeroPtBr(lonStr);
    if (!nome.trim() || lat === null || lon === null) {
      setGpsMensagem('Preencha nome, latitude e longitude válidas.');
      return;
    }
    onSalvarPonto({
      id: editId ?? gerarUuid(),
      codigo: codigo.trim() || `P${pontos.length + 1}`,
      nome: nome.trim(),
      descricao: descricao.trim(),
      latitude: lat,
      longitude: lon,
      tipo_agua: tipoAgua,
      classe_conama_id: classeConamaId || undefined,
      criado_em: new Date().toISOString(),
    });
    setModalPontoAberto(false);
  };

  const serieClorofila = useMemo(
    () =>
      [...coletas]
        .sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime())
        .map((c) => c.clorofila_a)
        .filter((v): v is number => v !== null && v !== undefined),
    [coletas],
  );

  const clorofilaMedia = useMemo(() => {
    if (serieClorofila.length === 0) return null;
    return serieClorofila.reduce((acc, v) => acc + v, 0) / serieClorofila.length;
  }, [serieClorofila]);

  const serieOd = useMemo(
    () =>
      [...coletas]
        .sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime())
        .map((c) => c.oxigenio_dissolvido)
        .filter((v): v is number => v !== null && v !== undefined),
    [coletas],
  );

  const ultimaColeta = coletas[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Cabeçalho do painel */}
      <header className="hc-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--hc-text)] sm:text-3xl">
            HidroCampo
          </h1>
          <p className="text-sm text-[var(--hc-text-muted)]">
            Caderno de campo digital · Qualidade da água e CONAMA nº 357/2005
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StatusSync status={statusSync} pendencias={pendenciasSync} />
          <button
            type="button"
            onClick={onAlternarTema}
            aria-label={temaEscuro ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap"
          >
            {temaEscuro ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                <span>Modo escuro</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Linha de 4 KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="hc-card flex items-end justify-between gap-3 p-5">
          <div>
            <div className="text-xs font-medium text-[var(--hc-text-muted)]">
              Pontos cadastrados
            </div>
            <div className="mt-2 font-mono-num text-3xl font-bold text-[var(--hc-text)]">
              <AnimatedNumber valor={pontos.length} casasDecimais={0} />
            </div>
            <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
              Estações georreferenciadas
            </div>
          </div>
        </div>

        <div className="hc-card flex items-end justify-between gap-3 p-5">
          <div>
            <div className="text-xs font-medium text-[var(--hc-text-muted)]">
              Coletas registradas
            </div>
            <div className="mt-2 font-mono-num text-3xl font-bold text-[var(--hc-text)]">
              <AnimatedNumber valor={coletas.length} casasDecimais={0} />
            </div>
            <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
              {coletas.filter((c) => c.status === 'concluida').length} concluídas ·{' '}
              {coletas.filter((c) => c.status === 'parcial').length} parciais
            </div>
          </div>
          <MiniSparkline valores={serieOd} cor="#14B8A6" />
        </div>

        <div className="hc-card flex flex-col justify-between p-5">
          <div className="text-xs font-medium text-[var(--hc-text-muted)]">
            Última campanha
          </div>
          <div className="mt-2 truncate text-lg font-bold text-[var(--hc-text)]">
            {ultimaColeta ? ultimaColeta.campanha_nome : 'Sem campanhas'}
          </div>
          <div className="mt-1 font-mono-num text-xs text-cyan-600 dark:text-cyan-300">
            {ultimaColeta ? formatarDataCurtaPtBr(ultimaColeta.data_hora) : '—'}
          </div>
        </div>

        <div className="hc-card flex items-end justify-between gap-3 p-5">
          <div>
            <div className="text-xs font-medium text-[var(--hc-text-muted)]">
              Clorofila-a média
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono-num text-3xl font-bold text-[#2DD4BF] dark:text-[#2DD4BF] text-teal-700">
                <AnimatedNumber valor={clorofilaMedia} casasDecimais={3} />
              </span>
              <span className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                µg/L
              </span>
            </div>
            <div className="mt-1 text-xs text-[var(--hc-text-muted)]">
              {classificarEstadoTrofico(clorofilaMedia).rotulo}
            </div>
          </div>
          <MiniSparkline valores={serieClorofila} cor="#06B6D4" />
        </div>
      </section>

      {/* Atalhos grandes */}
      <section className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onIrParaNovaColeta()}
          className="hc-btn-primary flex min-h-[76px] items-center justify-between gap-4 rounded-2xl p-5 text-left"
        >
          <div className="flex items-center gap-3.5">
            <PlusCircle className="h-7 w-7 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-display text-base font-bold">Nova coleta</div>
              <div className="text-xs opacity-85">
                Formulário guiado em 5 etapas
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onIrParaCalculadora}
          className="hc-card flex min-h-[76px] items-center justify-between gap-4 p-5 text-left transition-colors hover:border-cyan-400"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
              <FlaskConical className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="font-display text-base font-bold text-[var(--hc-text)]">
                Calculadora de Clorofila-a
              </div>
              <div className="text-xs text-[var(--hc-text-muted)]">
                Cálculo tricromático passo a passo
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--hc-text-muted)]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onIrParaMapa}
          className="hc-card flex min-h-[76px] items-center justify-between gap-4 p-5 text-left transition-colors hover:border-cyan-400"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-700 dark:text-teal-300">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="font-display text-base font-bold text-[var(--hc-text)]">
                Mapa de estações
              </div>
              <div className="text-xs text-[var(--hc-text-muted)]">
                Semáforo geográfico CONAMA
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--hc-text-muted)]" aria-hidden="true" />
        </button>
      </section>

      {/* Cartão Situação dos pontos */}
      <section className="hc-card p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--hc-text)]">
              Situação dos pontos
            </h2>
            <p className="text-xs text-[var(--hc-text-muted)]">
              Enquadramento mais recente na Resolução CONAMA nº 357/2005 e valores-chave
            </p>
          </div>
          <button
            type="button"
            onClick={abrirNovoPonto}
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span>Cadastrar ponto</span>
          </button>
        </div>

        {pontos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--hc-border)] py-10 text-center">
            <MapPin className="h-8 w-8 text-cyan-500/60" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[var(--hc-text)]">
              Nenhum ponto cadastrado
            </p>
            <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
              Adicione um ponto de monitoramento para iniciar as coletas.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {pontos.map((ponto) => {
              const ultima = coletas.find((c) => c.ponto_id === ponto.id) ?? null;
              const enq = ultima
                ? avaliarEnquadramentoConama(
                    ponto.tipo_agua,
                    ultima,
                    configConama,
                    ponto.classe_conama_id,
                  )
                : null;
              const classeAtiva = ponto.classe_conama_id
                ? configConama.classes_adicionais?.find(
                    (c) => c.id === ponto.classe_conama_id,
                  )
                : null;
              const limitesAtivos = obterLimitesConama(
                ponto.tipo_agua,
                configConama,
                ponto.classe_conama_id,
              );
              const trofico = classificarEstadoTrofico(ultima?.clorofila_a);

              return (
                <article
                  key={ponto.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-5 dark:bg-[#0B1F2A]/60"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[var(--hc-text)]">
                          {ponto.codigo} — {ponto.nome}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--hc-text-muted)]">
                          {classeAtiva
                            ? classeAtiva.referencia_classe
                            : `${rotuloTipoAgua(ponto.tipo_agua)} (${limitesAtivos.referencia_classe.split(' (')[0]})`}{' '}
                          ·{' '}
                          <span className="font-mono-num">
                            {formatarCoordenada(ponto.latitude)},{' '}
                            {formatarCoordenada(ponto.longitude)}
                          </span>
                        </p>
                      </div>

                      {enq ? (
                        <ConamaSemaforo status={enq.geral} />
                      ) : (
                        <ConamaSemaforo status="sem_padrao" rotuloCustomizado="Sem coleta" />
                      )}
                    </div>

                    {ultima ? (
                      <>
                        <div className="grid grid-cols-3 gap-3 rounded-xl border border-[var(--hc-border-subtle)] bg-white/80 p-3 dark:bg-[#0F2E3D]/70">
                          <div>
                            <div className="text-[11px] text-[var(--hc-text-muted)]">OD</div>
                            <div className="font-mono-num text-sm font-bold text-[var(--hc-text)]">
                              {formatarNumeroPtBr(ultima.oxigenio_dissolvido, 2)}{' '}
                              <span className="text-[11px] font-normal text-[var(--hc-text-muted)]">
                                mg/L
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[var(--hc-text-muted)]">pH</div>
                            <div className="font-mono-num text-sm font-bold text-[var(--hc-text)]">
                              {formatarNumeroPtBr(ultima.ph, 2)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[var(--hc-text-muted)]">
                              Clorofila-a
                            </div>
                            <div className="font-mono-num text-sm font-bold text-cyan-700 dark:text-[#2DD4BF]">
                              {formatarNumeroPtBr(ultima.clorofila_a, 3)}{' '}
                              <span className="text-[11px] font-normal text-[var(--hc-text-muted)]">
                                µg/L
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--hc-text-muted)]">
                          <span className="font-mono-num">
                            {formatarDataHoraPtBr(ultima.data_hora)}
                          </span>
                          <span>Estado trófico: {trofico.rotulo}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-[var(--hc-text-muted)]">
                        Nenhuma coleta registrada para este ponto ainda.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hc-border-subtle)] pt-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => abrirEditarPonto(ponto)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--hc-text-muted)] hover:bg-cyan-500/10 hover:text-[var(--hc-text)]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                      {pontos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoverPonto(ponto.id)}
                          aria-label={`Remover ponto ${ponto.codigo}`}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onIrParaNovaColeta(ponto.id)}
                        className="hc-btn-secondary min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                      >
                        Coletar aqui
                      </button>
                      <button
                        type="button"
                        onClick={() => onIrParaHistorico(ponto.id)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-500/25 dark:text-cyan-300 whitespace-nowrap"
                      >
                        <span>Histórico</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Nota regulatória */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
        {AVISO_RESOLUCAO_VIGENTE}
      </div>

      {/* Modal de Cadastro / Edição de Ponto */}
      {modalPontoAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="hc-card max-h-[90vh] w-full max-w-lg overflow-y-auto bg-white p-6 dark:bg-[#0F2E3D]">
            <h2 className="text-xl font-bold text-[var(--hc-text)]">
              {editId ? 'Editar Ponto de Monitoramento' : 'Novo Ponto de Monitoramento'}
            </h2>
            <form onSubmit={confirmarPonto} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <CampoMedicao
                  rotulo="Código"
                  valor={codigo}
                  onChange={setCodigo}
                  placeholder="P3"
                  inputMode="text"
                  required
                />
                <div className="col-span-2">
                  <CampoMedicao
                    rotulo="Nome do ponto"
                    valor={nome}
                    onChange={setNome}
                    placeholder="Ex.: Foz do Rio Paciência"
                    inputMode="text"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                  Descrição
                </label>
                <textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={2}
                  placeholder="Características do entorno, acesso e maré..."
                  className="w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <CampoMedicao
                  rotulo="Latitude"
                  valor={latStr}
                  onChange={setLatStr}
                  placeholder="-2,5003"
                  required
                />
                <CampoMedicao
                  rotulo="Longitude"
                  valor={lonStr}
                  onChange={setLonStr}
                  placeholder="-44,1650"
                  required
                />
              </div>

              <div>
                <button
                  type="button"
                  onClick={capturarGps}
                  disabled={carregandoGps}
                  className="hc-btn-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
                >
                  <LocateFixed className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  <span>
                    {carregandoGps
                      ? 'Obtendo localização GPS...'
                      : 'Capturar coordenadas via GPS'}
                  </span>
                </button>
                {gpsMensagem && (
                  <p className="mt-1.5 text-xs text-[var(--hc-text-muted)]">
                    {gpsMensagem}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                  Tipo de água (CONAMA 357/2005)
                </label>
                <select
                  value={tipoAgua}
                  onChange={(e) => {
                    const novoTipo = e.target.value as TipoAgua;
                    setTipoAgua(novoTipo);
                    if (classeConamaId) {
                      const cls = configConama.classes_adicionais?.find(
                        (c) => c.id === classeConamaId,
                      );
                      if (cls && cls.tipo_agua !== novoTipo) {
                        setClasseConamaId('');
                      }
                    }
                  }}
                  className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                >
                  <option value="doce">Água Doce (salinidade ≤ 0,5 ‰)</option>
                  <option value="salobra">Água Salobra (0,5 a 30 ‰)</option>
                  <option value="salina">Água Salina (salinidade ≥ 30 ‰)</option>
                </select>
              </div>

              {(configConama.classes_adicionais?.length ?? 0) > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                    Classe CONAMA específica
                  </label>
                  <select
                    value={classeConamaId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setClasseConamaId(id);
                      const cls = configConama.classes_adicionais?.find((c) => c.id === id);
                      if (cls) setTipoAgua(cls.tipo_agua);
                    }}
                    className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                  >
                    <option value="">
                      Padrão de {rotuloTipoAgua(tipoAgua)} ({configConama[tipoAgua].referencia_classe.split(' (')[0]})
                    </option>
                    {configConama.classes_adicionais?.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.referencia_classe}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalPontoAberto(false)}
                  className="hc-btn-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="hc-btn-primary min-h-[44px] rounded-xl px-5 py-2 text-sm"
                >
                  Salvar ponto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
