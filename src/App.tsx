/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  PlusCircle,
  Settings,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { ClorofilaView } from './components/ClorofilaView';
import { ConfiguracoesView } from './components/ConfiguracoesView';
import { FlutterArquivosModal } from './components/FlutterArquivosModal';
import { HistoricoView } from './components/HistoricoView';
import { InicioView } from './components/InicioView';
import { LoginView } from './components/LoginView';
import { LogoHidroCampo } from './components/LogoHidroCampo';
import { MapaView } from './components/MapaView';
import { NovaColetaView } from './components/NovaColetaView';
import { PainelControleView } from './components/PainelControleView';
import { StatusSync } from './components/StatusSync';
import { useAuthStore } from './store/useAuthStore';
import { useHidroCampoStore } from './store/useHidroCampoStore';
import { ColetaCampo } from './types/hidrocampo';

type AbaId =
  | 'inicio'
  | 'painel'
  | 'nova_coleta'
  | 'clorofila'
  | 'mapa'
  | 'historico'
  | 'configuracoes';

const ABAS_PRINCIPAIS: {
  id: Exclude<AbaId, 'configuracoes'>;
  rotulo: string;
  rotuloMobile: string;
  icone: typeof Home;
}[] = [
  { id: 'inicio', rotulo: 'Início', rotuloMobile: 'Início', icone: Home },
  {
    id: 'painel',
    rotulo: 'Painel de controle',
    rotuloMobile: 'Painel',
    icone: LayoutDashboard,
  },
  {
    id: 'nova_coleta',
    rotulo: 'Nova coleta',
    rotuloMobile: 'Coleta',
    icone: PlusCircle,
  },
  { id: 'clorofila', rotulo: 'Clorofila', rotuloMobile: 'Clorofila', icone: FlaskConical },
  { id: 'mapa', rotulo: 'Mapa', rotuloMobile: 'Mapa', icone: MapPin },
  { id: 'historico', rotulo: 'Histórico', rotuloMobile: 'Histórico', icone: BarChart3 },
];

export default function App() {
  const auth = useAuthStore();
  const store = useHidroCampoStore(auth.user);

  const [abaAtiva, setAbaAtiva] = useState<AbaId>('inicio');
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);
  const [coletaEmEdicao, setColetaEmEdicao] = useState<ColetaCampo | null>(null);
  const [pontoPreSelecionado, setPontoPreSelecionado] = useState<string | null>(null);
  const [coletaAlvoClorofila, setColetaAlvoClorofila] = useState<string | null>(null);
  const [pontoFiltroHistorico, setPontoFiltroHistorico] = useState<string | null>(null);
  const [flutterModalAberto, setFlutterModalAberto] = useState(false);

  const abrirNovaColeta = (pontoId?: string) => {
    setColetaEmEdicao(null);
    setPontoPreSelecionado(pontoId ?? null);
    setAbaAtiva('nova_coleta');
  };

  const abrirHistorico = (pontoId?: string) => {
    setPontoFiltroHistorico(pontoId ?? null);
    setAbaAtiva('historico');
  };

  if (auth.carregandoSessao) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--hc-bg)] p-6">
        <div className="hc-card flex items-center gap-3 px-6 py-4">
          <LogoHidroCampo tamanho={30} />
          <span className="text-sm font-medium text-[var(--hc-text)]">
            Carregando sessão HidroCampo...
          </span>
        </div>
      </div>
    );
  }

  if (!auth.user || auth.emRecuperacaoSenha) {
    return (
      <MotionConfig reducedMotion="user">
        <LoginView
          temaEscuro={store.temaEscuro}
          emRecuperacaoSenha={auth.emRecuperacaoSenha}
          onAlternarTema={store.alternarTema}
          onEntrar={auth.entrar}
          onCadastrar={auth.cadastrar}
          onSolicitarRecuperacao={auth.solicitarRecuperacao}
          onRedefinirSenha={auth.redefinirSenha}
          onAtualizarNovaSenha={auth.atualizarNovaSenha}
          onCancelarRecuperacao={auth.cancelarRecuperacao}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-[var(--hc-bg)] text-[var(--hc-text)]">
        {/* Barra lateral recolhível à esquerda no desktop */}
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-[var(--hc-border)] bg-white/80 backdrop-blur-md transition-[width] duration-200 dark:bg-[#0B1F2A]/95 md:flex no-print ${
            sidebarRecolhida ? 'w-20' : 'w-64'
          }`}
        >
          <div className="space-y-6 p-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setAbaAtiva('inicio')}
                className="flex items-center gap-2.5 overflow-hidden text-left"
              >
                <LogoHidroCampo tamanho={36} />
                {!sidebarRecolhida && (
                  <span className="font-display text-lg font-bold tracking-tight text-[var(--hc-text)] whitespace-nowrap">
                    HidroCampo
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSidebarRecolhida((v) => !v)}
                aria-label={sidebarRecolhida ? 'Expandir menu lateral' : 'Recolher menu lateral'}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--hc-text-muted)] hover:bg-cyan-500/10 hover:text-[var(--hc-text)]"
              >
                {sidebarRecolhida ? (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <nav aria-label="Navegação lateral" className="space-y-1.5">
              {ABAS_PRINCIPAIS.map((aba) => {
                const Icone = aba.icone;
                const ativa = abaAtiva === aba.id;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    onClick={() => setAbaAtiva(aba.id)}
                    title={sidebarRecolhida ? aba.rotulo : undefined}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      ativa
                        ? 'bg-gradient-to-r from-[#06B6D4]/20 to-[#14B8A6]/15 text-cyan-800 shadow-[0_0_16px_-6px_rgba(6,182,212,0.5)] dark:text-[#2DD4BF]'
                        : 'text-[var(--hc-text-muted)] hover:bg-cyan-500/8 hover:text-[var(--hc-text)]'
                    }`}
                  >
                    <Icone className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    {!sidebarRecolhida && (
                      <span className="truncate whitespace-nowrap">{aba.rotulo}</span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setAbaAtiva('configuracoes')}
                title={sidebarRecolhida ? 'Configurações' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  abaAtiva === 'configuracoes'
                    ? 'bg-gradient-to-r from-[#06B6D4]/20 to-[#14B8A6]/15 text-cyan-800 dark:text-[#2DD4BF]'
                    : 'text-[var(--hc-text-muted)] hover:bg-cyan-500/8 hover:text-[var(--hc-text)]'
                }`}
              >
                <Settings className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {!sidebarRecolhida && (
                  <span className="truncate whitespace-nowrap">Configurações</span>
                )}
              </button>
            </nav>
          </div>

          {/* Rodapé da sidebar com status de sincronização, usuário e botão sair */}
          <div className="space-y-3 border-t border-[var(--hc-border-subtle)] p-4">
            <StatusSync
              compacto={sidebarRecolhida}
              status={store.statusSync}
              pendencias={store.pendenciasSync}
              onSincronizar={store.sincronizarComSupabase}
            />

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 px-2.5 py-2 dark:bg-[#0F2E3D]/70">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#06B6D4] to-[#14B8A6] text-[#062129]">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                </div>
                {!sidebarRecolhida && (
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--hc-text)]">
                      {auth.user.nome}
                    </div>
                    <div className="truncate font-mono-num text-[10px] text-[var(--hc-text-muted)]">
                      {auth.user.email}
                    </div>
                  </div>
                )}
              </div>

              {!sidebarRecolhida && (
                <button
                  type="button"
                  onClick={auth.sair}
                  title="Sair da conta"
                  aria-label="Sair da conta"
                  className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-[var(--hc-text-muted)] hover:bg-red-500/12 hover:text-red-500"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {sidebarRecolhida && (
              <button
                type="button"
                onClick={auth.sair}
                title="Sair da conta"
                aria-label="Sair da conta"
                className="flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[var(--hc-border-subtle)] text-[var(--hc-text-muted)] hover:bg-red-500/12 hover:text-red-500"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </aside>

        {/* Área principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Cabeçalho compacto no celular */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--hc-border)] bg-white/85 px-4 backdrop-blur-md dark:bg-[#0B1F2A]/90 md:hidden no-print">
            <button
              type="button"
              onClick={() => setAbaAtiva('inicio')}
              className="flex items-center gap-2"
            >
              <LogoHidroCampo tamanho={28} />
              <span className="font-display text-base font-bold text-[var(--hc-text)]">
                HidroCampo
              </span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAbaAtiva('configuracoes')}
                aria-label="Abrir configurações"
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl ${
                  abaAtiva === 'configuracoes'
                    ? 'text-cyan-500'
                    : 'text-[var(--hc-text-muted)]'
                }`}
              >
                <Settings className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={auth.sair}
                aria-label="Sair da conta"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--hc-text-muted)] hover:text-red-500"
              >
                <LogOut className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:px-8 md:pb-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={abaAtiva}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {abaAtiva === 'inicio' && (
                  <InicioView
                    pontos={store.pontos}
                    coletas={store.coletas}
                    configConama={store.conama}
                    temaEscuro={store.temaEscuro}
                    statusSync={store.statusSync}
                    pendenciasSync={store.pendenciasSync}
                    onAlternarTema={store.alternarTema}
                    onSalvarPonto={store.salvarPonto}
                    onRemoverPonto={store.removerPonto}
                    onIrParaNovaColeta={abrirNovaColeta}
                    onIrParaCalculadora={() => setAbaAtiva('clorofila')}
                    onIrParaMapa={() => setAbaAtiva('mapa')}
                    onIrParaHistorico={abrirHistorico}
                  />
                )}

                {abaAtiva === 'painel' && (
                  <PainelControleView
                    usuario={auth.user}
                    pontosLocais={store.pontos}
                    coletasLocais={store.coletas}
                    configConama={store.conama}
                    onAbrirColeta={(c) => {
                      setColetaEmEdicao(c);
                      setAbaAtiva('nova_coleta');
                    }}
                  />
                )}

                {abaAtiva === 'nova_coleta' && (
                  <NovaColetaView
                    pontos={store.pontos}
                    coletaEdicao={coletaEmEdicao}
                    pontoInicialId={pontoPreSelecionado}
                    configConama={store.conama}
                    onSalvarColeta={(c) => {
                      store.salvarColeta(c);
                      setColetaEmEdicao(c);
                    }}
                    onCancelarEdicao={() => setColetaEmEdicao(null)}
                    onIrParaClorofilaComColeta={(c) => {
                      setColetaAlvoClorofila(c.id);
                      setAbaAtiva('clorofila');
                    }}
                  />
                )}

                {abaAtiva === 'clorofila' && (
                  <ClorofilaView
                    equacao={store.equacao}
                    coletas={store.coletas}
                    pontos={store.pontos}
                    configConama={store.conama}
                    coletaAlvoId={coletaAlvoClorofila}
                    onVincularColeta={store.salvarColeta}
                  />
                )}

                {abaAtiva === 'mapa' && (
                  <MapaView
                    pontos={store.pontos}
                    coletas={store.coletas}
                    configConama={store.conama}
                    temaEscuro={store.temaEscuro}
                    onIrParaNovaColeta={abrirNovaColeta}
                    onIrParaHistorico={abrirHistorico}
                  />
                )}

                {abaAtiva === 'historico' && (
                  <HistoricoView
                    pontos={store.pontos}
                    coletas={store.coletas}
                    configConama={store.conama}
                    equacao={store.equacao}
                    pontoFiltroInicial={pontoFiltroHistorico}
                    onEditarColeta={(c) => {
                      setColetaEmEdicao(c);
                      setAbaAtiva('nova_coleta');
                    }}
                    onRemoverColeta={store.removerColeta}
                  />
                )}

                {abaAtiva === 'configuracoes' && (
                  <ConfiguracoesView
                    usuario={auth.user}
                    onSair={auth.sair}
                    temaEscuro={store.temaEscuro}
                    onAlternarTema={store.alternarTema}
                    configConama={store.conama}
                    onAtualizarConama={store.atualizarConama}
                    equacao={store.equacao}
                    onAtualizarEquacao={store.atualizarEquacao}
                    pontos={store.pontos}
                    coletas={store.coletas}
                    onImportarBackup={store.importarBackup}
                    onRestaurarSeed={store.restaurarSeed}
                    onAbrirFlutterModal={() => setFlutterModalAberto(true)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Barra inferior flutuante no celular */}
        <nav
          aria-label="Navegação inferior"
          className="fixed bottom-3 left-3 right-3 z-40 grid h-16 grid-cols-6 items-center rounded-2xl border border-[var(--hc-border)] bg-white/90 px-1 shadow-xl backdrop-blur-md dark:bg-[#0F2E3D]/92 md:hidden no-print"
        >
          {ABAS_PRINCIPAIS.map((aba) => {
            const Icone = aba.icone;
            const ativa = abaAtiva === aba.id;
            return (
              <button
                key={aba.id}
                type="button"
                onClick={() => setAbaAtiva(aba.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-all ${
                  ativa
                    ? 'bg-cyan-500/15 font-semibold text-cyan-600 shadow-[0_0_16px_-4px_rgba(6,182,212,0.55)] dark:text-[#2DD4BF]'
                    : 'text-[var(--hc-text-muted)]'
                }`}
              >
                <Icone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-[10px] leading-tight whitespace-nowrap">
                  {aba.rotuloMobile}
                </span>
              </button>
            );
          })}
        </nav>

        <FlutterArquivosModal
          aberto={flutterModalAberto}
          onFechar={() => setFlutterModalAberto(false)}
        />
      </div>
    </MotionConfig>
  );
}
