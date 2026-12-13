import { Code2, Download, LogOut, Moon, Plus, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EQUACAO_CLOROFILA_PADRAO } from '../core/clorofila';
import {
  AVISO_RESOLUCAO_VIGENTE,
  CONFIGURACAO_CONAMA_PADRAO,
  MODELOS_CLASSE_CONAMA,
  rotuloTipoAgua,
} from '../core/conama';
import { formatarNumeroPtBr, parseNumeroPtBr } from '../core/formatters';
import { AuthUser } from '../services/authRepository';
import {
  ClasseConama,
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PontoMonitoramento,
  TipoAgua,
} from '../types/hidrocampo';
import { exportarBackupJson, exportarCsv } from '../utils/exportadores';
import { CampoMedicao } from './CampoMedicao';

interface ConfiguracoesViewProps {
  usuario: AuthUser;
  onSair: () => void;
  temaEscuro: boolean;
  onAlternarTema: () => void;
  configConama: ConfiguracaoConama;
  onAtualizarConama: (c: ConfiguracaoConama) => void;
  equacao: EquacaoClorofilaConfig;
  onAtualizarEquacao: (e: EquacaoClorofilaConfig) => void;
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  onImportarBackup: (json: string) => { ok: boolean; mensagem: string };
  onRestaurarSeed: () => void;
  onAbrirFlutterModal: () => void;
}

export function ConfiguracoesView({
  usuario,
  onSair,
  temaEscuro,
  onAlternarTema,
  configConama,
  onAtualizarConama,
  equacao,
  onAtualizarEquacao,
  pontos,
  coletas,
  onImportarBackup,
  onRestaurarSeed,
  onAbrirFlutterModal,
}: ConfiguracoesViewProps) {
  const [conamaDraft, setConamaDraft] = useState<ConfiguracaoConama>(configConama);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const [modalClasseAberto, setModalClasseAberto] = useState(false);
  const [novaNome, setNovaNome] = useState('');
  const [novaTipo, setNovaTipo] = useState<TipoAgua>('doce');
  const [novaPhMin, setNovaPhMin] = useState('6,0');
  const [novaPhMax, setNovaPhMax] = useState('9,0');
  const [novaOdMin, setNovaOdMin] = useState('6,0');
  const [novaSalMin, setNovaSalMin] = useState('');
  const [novaSalMax, setNovaSalMax] = useState('0,5');
  const [novaClMax, setNovaClMax] = useState('10,0');

  useEffect(() => {
    setConamaDraft(configConama);
  }, [configConama]);

  const abrirModalNovaClasse = () => {
    const modelo = MODELOS_CLASSE_CONAMA[0];
    setNovaNome(modelo.referencia_classe);
    setNovaTipo(modelo.tipo_agua);
    setNovaPhMin(modelo.ph_min !== null ? formatarNumeroPtBr(modelo.ph_min, 1) : '');
    setNovaPhMax(modelo.ph_max !== null ? formatarNumeroPtBr(modelo.ph_max, 1) : '');
    setNovaOdMin(modelo.od_min !== null ? formatarNumeroPtBr(modelo.od_min, 1) : '');
    setNovaSalMin(
      modelo.salinidade_min !== null ? formatarNumeroPtBr(modelo.salinidade_min, 1) : '',
    );
    setNovaSalMax(
      modelo.salinidade_max !== null ? formatarNumeroPtBr(modelo.salinidade_max, 1) : '',
    );
    setNovaClMax(
      modelo.clorofila_max !== null ? formatarNumeroPtBr(modelo.clorofila_max, 1) : '',
    );
    setModalClasseAberto(true);
  };

  const aplicarModeloClasse = (modelo: Omit<ClasseConama, 'id'>) => {
    setNovaNome(modelo.referencia_classe);
    setNovaTipo(modelo.tipo_agua);
    setNovaPhMin(modelo.ph_min !== null ? formatarNumeroPtBr(modelo.ph_min, 1) : '');
    setNovaPhMax(modelo.ph_max !== null ? formatarNumeroPtBr(modelo.ph_max, 1) : '');
    setNovaOdMin(modelo.od_min !== null ? formatarNumeroPtBr(modelo.od_min, 1) : '');
    setNovaSalMin(
      modelo.salinidade_min !== null ? formatarNumeroPtBr(modelo.salinidade_min, 1) : '',
    );
    setNovaSalMax(
      modelo.salinidade_max !== null ? formatarNumeroPtBr(modelo.salinidade_max, 1) : '',
    );
    setNovaClMax(
      modelo.clorofila_max !== null ? formatarNumeroPtBr(modelo.clorofila_max, 1) : '',
    );
  };

  const confirmarNovaClasse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNome.trim()) return;
    const novaClasse: ClasseConama = {
      id: `classe-${Date.now()}`,
      tipo_agua: novaTipo,
      referencia_classe: novaNome.trim(),
      ph_min: parseNumeroPtBr(novaPhMin),
      ph_max: parseNumeroPtBr(novaPhMax),
      od_min: parseNumeroPtBr(novaOdMin),
      salinidade_min: parseNumeroPtBr(novaSalMin),
      salinidade_max: parseNumeroPtBr(novaSalMax),
      clorofila_max: parseNumeroPtBr(novaClMax),
    };
    const atualizado: ConfiguracaoConama = {
      ...conamaDraft,
      classes_adicionais: [...(conamaDraft.classes_adicionais ?? []), novaClasse],
    };
    setConamaDraft(atualizado);
    onAtualizarConama(atualizado);
    setModalClasseAberto(false);
    setMensagem(`Classe "${novaClasse.referencia_classe}" adicionada aos limites CONAMA.`);
  };

  const removerClasseAdicional = (id: string) => {
    const atualizado: ConfiguracaoConama = {
      ...conamaDraft,
      classes_adicionais: (conamaDraft.classes_adicionais ?? []).filter((c) => c.id !== id),
    };
    setConamaDraft(atualizado);
    onAtualizarConama(atualizado);
    setMensagem('Classe removida dos limites CONAMA.');
  };

  const handleImportar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const texto = await file.text();
    const res = onImportarBackup(texto);
    setMensagem(res.mensagem);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--hc-text)]">
          Configurações
        </h1>
        <p className="text-sm text-[var(--hc-text-muted)]">
          Sessão da conta, aparência, limites CONAMA nº 357/2005, equação e backup offline.
        </p>
      </div>

      {mensagem && (
        <div className="rounded-2xl border border-cyan-500/35 bg-cyan-500/12 p-4 text-sm text-cyan-800 dark:text-cyan-200">
          {mensagem}
        </div>
      )}

      {/* Conta e sessão */}
      <section className="hc-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-bold text-[var(--hc-text)]">
            Conta conectada
          </h2>
          <p className="text-xs text-[var(--hc-text-muted)]">
            {usuario.nome} · <span className="font-mono-num">{usuario.email}</span> (
            {usuario.modo === 'supabase'
              ? 'conectado ao Supabase Auth'
              : 'modo reserva local offline'}
            )
          </p>
        </div>

        <button
          type="button"
          onClick={onSair}
          className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl border-red-500/35 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sair</span>
        </button>
      </section>

      {/* 1. Aparência */}
      <section className="hc-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-bold text-[var(--hc-text)]">Aparência</h2>
          <p className="text-xs text-[var(--hc-text-muted)]">
            Modo escuro azul-petróleo para laboratório e modo claro de alto contraste para leitura sob sol.
          </p>
        </div>

        <button
          type="button"
          onClick={onAlternarTema}
          className="hc-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
        >
          {temaEscuro ? (
            <>
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>Alternar para modo claro</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Alternar para modo escuro</span>
            </>
          )}
        </button>
      </section>

      {/* 2. Limites CONAMA */}
      <section className="hc-card space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--hc-text)]">
              Limites CONAMA nº 357/2005
            </h2>
            <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
              {AVISO_RESOLUCAO_VIGENTE}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={abrirModalNovaClasse}
              className="hc-btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Inserir classe</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setConamaDraft(CONFIGURACAO_CONAMA_PADRAO);
                onAtualizarConama(CONFIGURACAO_CONAMA_PADRAO);
                setMensagem('Limites CONAMA restaurados para o padrão.');
              }}
              className="hc-btn-secondary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restaurar padrão</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {(['doce', 'salobra', 'salina'] as TipoAgua[]).map((tipo) => {
            const l = conamaDraft[tipo];
            const updateField = (
              campo:
                | 'ph_min'
                | 'ph_max'
                | 'od_min'
                | 'salinidade_min'
                | 'salinidade_max'
                | 'clorofila_max',
              raw: string,
            ) => {
              const val = parseNumeroPtBr(raw);
              setConamaDraft((prev) => ({
                ...prev,
                [tipo]: { ...prev[tipo], [campo]: val },
              }));
            };

            return (
              <div
                key={tipo}
                className="rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-4 dark:bg-[#0B1F2A]/60"
              >
                <h3 className="text-sm font-bold text-[var(--hc-text)]">
                  {l.referencia_classe}
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <CampoMedicao
                    rotulo="pH mínimo"
                    valor={l.ph_min !== null ? formatarNumeroPtBr(l.ph_min, 1) : ''}
                    onChange={(v) => updateField('ph_min', v)}
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="pH máximo"
                    valor={l.ph_max !== null ? formatarNumeroPtBr(l.ph_max, 1) : ''}
                    onChange={(v) => updateField('ph_max', v)}
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="OD mínimo"
                    valor={l.od_min !== null ? formatarNumeroPtBr(l.od_min, 1) : ''}
                    onChange={(v) => updateField('od_min', v)}
                    unidade="mg/L"
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="Salinidade mín."
                    valor={
                      l.salinidade_min !== null
                        ? formatarNumeroPtBr(l.salinidade_min, 1)
                        : ''
                    }
                    onChange={(v) => updateField('salinidade_min', v)}
                    unidade="‰"
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="Salinidade máx."
                    valor={
                      l.salinidade_max !== null
                        ? formatarNumeroPtBr(l.salinidade_max, 1)
                        : ''
                    }
                    onChange={(v) => updateField('salinidade_max', v)}
                    unidade="‰"
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="Clorofila-a máx."
                    valor={
                      l.clorofila_max !== null
                        ? formatarNumeroPtBr(l.clorofila_max, 1)
                        : ''
                    }
                    onChange={(v) => updateField('clorofila_max', v)}
                    unidade="µg/L"
                    placeholder="Sem padrão"
                  />
                </div>
              </div>
            );
          })}

          {/* Classes adicionadas pelo usuário */}
          {(conamaDraft.classes_adicionais ?? []).map((classe) => {
            const updateCustom = (
              campo:
                | 'ph_min'
                | 'ph_max'
                | 'od_min'
                | 'salinidade_min'
                | 'salinidade_max'
                | 'clorofila_max',
              raw: string,
            ) => {
              const val = parseNumeroPtBr(raw);
              setConamaDraft((prev) => ({
                ...prev,
                classes_adicionais: (prev.classes_adicionais ?? []).map((item) =>
                  item.id === classe.id ? { ...item, [campo]: val } : item,
                ),
              }));
            };

            return (
              <div
                key={classe.id}
                className="rounded-xl border border-cyan-500/35 bg-cyan-500/5 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--hc-text)]">
                      {classe.referencia_classe}
                    </h3>
                    <span className="text-xs text-[var(--hc-text-muted)]">
                      Tipo base: {rotuloTipoAgua(classe.tipo_agua)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removerClasseAdicional(classe.id)}
                    aria-label={`Remover classe ${classe.referencia_classe}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remover</span>
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <CampoMedicao
                    rotulo="pH mínimo"
                    valor={classe.ph_min !== null ? formatarNumeroPtBr(classe.ph_min, 1) : ''}
                    onChange={(v) => updateCustom('ph_min', v)}
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="pH máximo"
                    valor={classe.ph_max !== null ? formatarNumeroPtBr(classe.ph_max, 1) : ''}
                    onChange={(v) => updateCustom('ph_max', v)}
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="OD mínimo"
                    valor={classe.od_min !== null ? formatarNumeroPtBr(classe.od_min, 1) : ''}
                    onChange={(v) => updateCustom('od_min', v)}
                    unidade="mg/L"
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="Salinidade mín."
                    valor={
                      classe.salinidade_min !== null
                        ? formatarNumeroPtBr(classe.salinidade_min, 1)
                        : ''
                    }
                    onChange={(v) => updateCustom('salinidade_min', v)}
                    unidade="‰"
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="Salinidade máx."
                    valor={
                      classe.salinidade_max !== null
                        ? formatarNumeroPtBr(classe.salinidade_max, 1)
                        : ''
                    }
                    onChange={(v) => updateCustom('salinidade_max', v)}
                    unidade="‰"
                    placeholder="Sem padrão"
                  />
                  <CampoMedicao
                    rotulo="Clorofila-a máx."
                    valor={
                      classe.clorofila_max !== null
                        ? formatarNumeroPtBr(classe.clorofila_max, 1)
                        : ''
                    }
                    onChange={(v) => updateCustom('clorofila_max', v)}
                    unidade="µg/L"
                    placeholder="Sem padrão"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              onAtualizarConama(conamaDraft);
              setMensagem('Limites CONAMA salvos com sucesso.');
            }}
            className="hc-btn-primary min-h-[44px] rounded-xl px-5 py-2 text-sm"
          >
            Salvar limites CONAMA
          </button>
        </div>
      </section>

      {/* 3. Equação de Clorofila-a */}
      <section className="hc-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--hc-text)]">
              Equação de Clorofila-a
            </h2>
            <p className="font-mono-num text-xs text-[var(--hc-text-muted)]">
              [k665·A665 − (k645·A645 + k630·A630 + k750·A750)] × V1 / (V2 · L)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onAtualizarEquacao(EQUACAO_CLOROFILA_PADRAO);
              setMensagem('Coeficientes da equação restaurados para o padrão (11,6; 1,31; 0,14; 1,0).');
            }}
            className="hc-btn-secondary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restaurar padrão</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CampoMedicao
            rotulo="Coef. A665"
            valor={String(equacao.coef_665).replace('.', ',')}
            onChange={(raw) => {
              const v = parseNumeroPtBr(raw);
              if (v !== null) onAtualizarEquacao({ ...equacao, coef_665: v });
            }}
          />
          <CampoMedicao
            rotulo="Coef. A645"
            valor={String(equacao.coef_645).replace('.', ',')}
            onChange={(raw) => {
              const v = parseNumeroPtBr(raw);
              if (v !== null) onAtualizarEquacao({ ...equacao, coef_645: v });
            }}
          />
          <CampoMedicao
            rotulo="Coef. A630"
            valor={String(equacao.coef_630).replace('.', ',')}
            onChange={(raw) => {
              const v = parseNumeroPtBr(raw);
              if (v !== null) onAtualizarEquacao({ ...equacao, coef_630: v });
            }}
          />
          <CampoMedicao
            rotulo="Coef. A750"
            valor={String(equacao.coef_750).replace('.', ',')}
            onChange={(raw) => {
              const v = parseNumeroPtBr(raw);
              if (v !== null) onAtualizarEquacao({ ...equacao, coef_750: v });
            }}
          />
        </div>
      </section>

      {/* 4. Dados e backup */}
      <section className="hc-card space-y-4 p-6">
        <div>
          <h2 className="text-lg font-bold text-[var(--hc-text)]">
            Dados e backup
          </h2>
          <p className="text-xs text-[var(--hc-text-muted)]">
            Exporte seus registros em CSV ou JSON, restaure backups ou visualize o código-fonte Flutter.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportarCsv(coletas, pontos, configConama)}
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span>Exportar CSV</span>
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
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-4 w-4 text-teal-500" aria-hidden="true" />
            <span>Exportar Backup JSON</span>
          </button>

          <label className="hc-btn-secondary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold">
            <Upload className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span>Importar JSON</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImportar}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              onRestaurarSeed();
              setMensagem('Dados iniciais da campanha de 15/10/2026 restaurados.');
            }}
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Restaurar seed 15/10/2026</span>
          </button>

          <button
            type="button"
            onClick={onAbrirFlutterModal}
            className="hc-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Code2 className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span>Ver projeto Flutter (Dart)</span>
          </button>
        </div>
      </section>

      {/* Modal para inserir nova classe CONAMA */}
      {modalClasseAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="hc-card max-h-[90vh] w-full max-w-xl overflow-y-auto bg-white p-6 dark:bg-[#0F2E3D]">
            <h2 className="text-xl font-bold text-[var(--hc-text)]">
              Inserir classe — CONAMA nº 357/2005
            </h2>
            <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
              Escolha um modelo da resolução ou personalize os limites e vincule aos seus pontos de coleta.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {MODELOS_CLASSE_CONAMA.map((m) => (
                <button
                  key={m.referencia_classe}
                  type="button"
                  onClick={() => aplicarModeloClasse(m)}
                  className="hc-btn-secondary min-h-[36px] rounded-full px-3 py-1 text-xs font-medium"
                >
                  {m.referencia_classe.split(' (')[0]}
                </button>
              ))}
            </div>

            <form onSubmit={confirmarNovaClasse} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <CampoMedicao
                    rotulo="Nome / Referência da classe"
                    valor={novaNome}
                    onChange={setNovaNome}
                    placeholder="Ex.: Água Doce — Classe 1"
                    inputMode="text"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                    Tipo de água
                  </label>
                  <select
                    value={novaTipo}
                    onChange={(e) => setNovaTipo(e.target.value as TipoAgua)}
                    className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3 py-2 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                  >
                    <option value="doce">Água Doce</option>
                    <option value="salobra">Água Salobra</option>
                    <option value="salina">Água Salina</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <CampoMedicao
                  rotulo="pH mínimo"
                  valor={novaPhMin}
                  onChange={setNovaPhMin}
                  placeholder="6,0"
                />
                <CampoMedicao
                  rotulo="pH máximo"
                  valor={novaPhMax}
                  onChange={setNovaPhMax}
                  placeholder="9,0"
                />
                <CampoMedicao
                  rotulo="OD mínimo"
                  valor={novaOdMin}
                  onChange={setNovaOdMin}
                  unidade="mg/L"
                  placeholder="6,0"
                />
                <CampoMedicao
                  rotulo="Salinidade mín."
                  valor={novaSalMin}
                  onChange={setNovaSalMin}
                  unidade="‰"
                  placeholder="Sem padrão"
                />
                <CampoMedicao
                  rotulo="Salinidade máx."
                  valor={novaSalMax}
                  onChange={setNovaSalMax}
                  unidade="‰"
                  placeholder="0,5"
                />
                <CampoMedicao
                  rotulo="Clorofila-a máx."
                  valor={novaClMax}
                  onChange={setNovaClMax}
                  unidade="µg/L"
                  placeholder="10,0"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalClasseAberto(false)}
                  className="hc-btn-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="hc-btn-primary min-h-[44px] rounded-xl px-5 py-2 text-sm"
                >
                  Adicionar classe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
