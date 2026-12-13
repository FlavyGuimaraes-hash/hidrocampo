import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  Moon,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { isSupabaseConfigurada } from '../lib/supabase';
import { AuthResult } from '../services/authRepository';
import { LogoHidroCampo } from './LogoHidroCampo';
import { StatusSync } from './StatusSync';

interface LoginViewProps {
  temaEscuro: boolean;
  emRecuperacaoSenha?: boolean;
  onAlternarTema: () => void;
  onEntrar: (email: string, senha: string) => Promise<AuthResult>;
  onCadastrar: (nome: string, email: string, senha: string) => Promise<AuthResult>;
  onSolicitarRecuperacao: (email: string) => Promise<AuthResult>;
  onRedefinirSenha: (
    email: string,
    codigo: string,
    novaSenha: string,
  ) => Promise<AuthResult>;
  onAtualizarNovaSenha: (novaSenha: string) => Promise<AuthResult>;
  onCancelarRecuperacao?: () => void;
}

type ModoLogin = 'entrar' | 'cadastrar' | 'recuperar' | 'nova_senha';

export function LoginView({
  temaEscuro,
  emRecuperacaoSenha = false,
  onAlternarTema,
  onEntrar,
  onCadastrar,
  onSolicitarRecuperacao,
  onRedefinirSenha,
  onAtualizarNovaSenha,
  onCancelarRecuperacao,
}: LoginViewProps) {
  const supabaseAtivo = isSupabaseConfigurada();

  const [modo, setModo] = useState<ModoLogin>(
    emRecuperacaoSenha ? 'nova_senha' : 'entrar',
  );
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState(supabaseAtivo ? '' : 'campo@hidrocampo.local');
  const [senha, setSenha] = useState(supabaseAtivo ? '' : 'hidrocampo');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [etapaRecuperacao, setEtapaRecuperacao] = useState<'email' | 'codigo' | 'enviado'>('email');
  const [codigoDigitado, setCodigoDigitado] = useState('');
  const [codigoGeradoLocal, setCodigoGeradoLocal] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');

  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  const modoEfetivo: ModoLogin = emRecuperacaoSenha ? 'nova_senha' : modo;

  const limparMensagens = () => {
    setErro(null);
    setAviso(null);
  };

  const handleSubmitEntrar = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    setProcessando(true);
    const res = await onEntrar(email, senha);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'Não foi possível entrar.');
    }
  };

  const handleSubmitCadastrar = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    if (senha !== confirmarSenha) {
      setErro('As senhas digitadas não conferem.');
      return;
    }
    setProcessando(true);
    const res = await onCadastrar(nome, email, senha);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'Não foi possível criar a conta.');
      return;
    }
    if (res.requiresEmailConfirmation) {
      setAviso(
        res.mensagem ??
          'Cadastro realizado! Confirme seu e-mail para entrar na sua conta.',
      );
      setSenha('');
      setConfirmarSenha('');
    }
  };

  const handleSolicitarRecuperacao = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    setProcessando(true);
    const res = await onSolicitarRecuperacao(email);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'Não foi possível iniciar a recuperação de senha.');
      return;
    }
    if (res.emailEnviado) {
      setAviso(
        res.mensagem ??
          'Enviamos um link de recuperação para o seu e-mail.',
      );
      setEtapaRecuperacao('enviado');
      return;
    }
    setCodigoGeradoLocal(res.codigoRecuperacaoLocal ?? null);
    setAviso(
      res.mensagem ??
        'Código de recuperação gerado. Insira abaixo para redefinir sua senha.',
    );
    setEtapaRecuperacao('codigo');
  };

  const handleConfirmarCodigoLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    setProcessando(true);
    const res = await onRedefinirSenha(email, codigoDigitado, novaSenha);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'Não foi possível redefinir a senha.');
    }
  };

  const handleSalvarNovaSenhaSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    if (novaSenha !== confirmarNovaSenha) {
      setErro('As senhas digitadas não conferem.');
      return;
    }
    setProcessando(true);
    const res = await onAtualizarNovaSenha(novaSenha);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'Não foi possível atualizar a senha.');
      return;
    }
    setAviso(res.mensagem ?? 'Senha atualizada com sucesso.');
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--hc-bg)] px-4 py-6 text-[var(--hc-text)] sm:px-6">
      {/* Barra superior */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <LogoHidroCampo tamanho={34} />
          <span className="font-display text-lg font-bold tracking-tight">
            HidroCampo
          </span>
        </div>

        <div className="flex items-center gap-3">
          <StatusSync compacto />
          <button
            type="button"
            onClick={onAlternarTema}
            aria-label={temaEscuro ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
            className="hc-btn-secondary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium"
          >
            {temaEscuro ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-cyan-700" aria-hidden="true" />
                <span className="hidden sm:inline">Modo escuro</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Cartão central de autenticação */}
      <main className="mx-auto my-8 w-full max-w-md">
        <div className="hc-card p-6 sm:p-8">
          {modoEfetivo === 'entrar' && (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[var(--hc-text)]">
                  Entrar no HidroCampo
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  {supabaseAtivo
                    ? 'Acesse sua conta para sincronizar pontos e coletas com o Supabase.'
                    : 'Modo reserva local ativo. Defina VITE_SUPABASE_ANON_KEY para ativar a nuvem.'}
                </p>
              </div>

              <form onSubmit={handleSubmitEntrar} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                    E-mail
                  </label>
                  <div className="relative flex items-center">
                    <Mail
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--hc-text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="pesquisador@instituicao.br"
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 pl-10 pr-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Senha
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        limparMensagens();
                        setEtapaRecuperacao('email');
                        setCodigoGeradoLocal(null);
                        setCodigoDigitado('');
                        setNovaSenha('');
                        setModo('recuperar');
                      }}
                      className="text-xs font-medium text-cyan-600 hover:underline dark:text-[#2DD4BF]"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <KeyRound
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--hc-text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type={mostrarSenha ? 'text' : 'password'}
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 pl-10 pr-11 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarSenha((v) => !v)}
                      aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-2 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]"
                    >
                      {mostrarSenha ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {erro && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/12 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                    {erro}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={processando}
                  className="hc-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{processando ? 'Entrando...' : 'Entrar'}</span>
                </button>
              </form>

              {!supabaseAtivo && (
                <div className="mt-5 rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-3 text-xs text-[var(--hc-text-muted)] dark:bg-[#0B1F2A]/60">
                  <div>
                    Acesso reserva offline:{' '}
                    <span className="font-mono-num font-semibold text-[var(--hc-text)]">
                      campo@hidrocampo.local
                    </span>{' '}
                    · senha{' '}
                    <span className="font-mono-num font-semibold text-[var(--hc-text)]">
                      hidrocampo
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-5 border-t border-[var(--hc-border-subtle)] pt-4 text-center text-xs text-[var(--hc-text-muted)]">
                Ainda não tem conta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    limparMensagens();
                    setNome('');
                    setSenha('');
                    setConfirmarSenha('');
                    setModo('cadastrar');
                  }}
                  className="font-semibold text-cyan-600 hover:underline dark:text-[#2DD4BF]"
                >
                  Criar cadastro
                </button>
              </div>
            </>
          )}

          {modoEfetivo === 'cadastrar' && (
            <>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    limparMensagens();
                    setModo('entrar');
                  }}
                  className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Voltar para entrar</span>
                </button>
                <h1 className="text-2xl font-bold text-[var(--hc-text)]">
                  Cadastro de usuário
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  {supabaseAtivo
                    ? 'Crie seu acesso no Supabase para registrar e sincronizar suas coletas.'
                    : 'Cadastre seu perfil de campo na reserva local deste dispositivo.'}
                </p>
              </div>

              {aviso ? (
                <div className="mt-5 space-y-4">
                  <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 p-4 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{aviso}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      limparMensagens();
                      setModo('entrar');
                    }}
                    className="hc-btn-primary min-h-[46px] w-full rounded-xl px-5 py-2.5 text-sm"
                  >
                    Ir para login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitCadastrar} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Nome completo
                    </label>
                    <input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      placeholder="Ex.: Dra. Ana Silva"
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      E-mail
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="pesquisador@instituicao.br"
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Senha (mínimo 6 caracteres)
                    </label>
                    <input
                      type="password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      required
                      minLength={6}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Confirmar senha
                    </label>
                    <input
                      type="password"
                      value={confirmarSenha}
                      onChange={(e) => setConfirmarSenha(e.target.value)}
                      required
                      minLength={6}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  {erro && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/12 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                      {erro}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={processando}
                    className="hc-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-60"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{processando ? 'Cadastrando...' : 'Criar conta'}</span>
                  </button>
                </form>
              )}
            </>
          )}

          {modoEfetivo === 'recuperar' && (
            <>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    limparMensagens();
                    setModo('entrar');
                  }}
                  className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hc-text-muted)] hover:text-[var(--hc-text)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Voltar para login</span>
                </button>
                <h1 className="text-2xl font-bold text-[var(--hc-text)]">
                  Esqueci minha senha
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  {etapaRecuperacao === 'email'
                    ? supabaseAtivo
                      ? 'Informe seu e-mail para receber o link de redefinição do Supabase.'
                      : 'Informe o e-mail da conta para gerar um código de redefinição offline.'
                    : etapaRecuperacao === 'enviado'
                      ? 'Verifique sua caixa de entrada e spam.'
                      : 'Digite o código gerado e defina sua nova senha.'}
                </p>
              </div>

              {etapaRecuperacao === 'email' && (
                <form onSubmit={handleSolicitarRecuperacao} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      E-mail cadastrado
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="pesquisador@instituicao.br"
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  {erro && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/12 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                      {erro}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={processando}
                    className="hc-btn-primary min-h-[48px] w-full rounded-xl px-5 py-3 text-sm disabled:opacity-60"
                  >
                    {processando
                      ? 'Enviando...'
                      : supabaseAtivo
                        ? 'Enviar link de recuperação'
                        : 'Gerar código de recuperação'}
                  </button>
                </form>
              )}

              {etapaRecuperacao === 'enviado' && (
                <div className="mt-5 space-y-4">
                  {aviso && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 p-4 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{aviso}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      limparMensagens();
                      setModo('entrar');
                    }}
                    className="hc-btn-secondary min-h-[46px] w-full rounded-xl px-5 py-2.5 text-sm font-semibold"
                  >
                    Voltar para o login
                  </button>
                </div>
              )}

              {etapaRecuperacao === 'codigo' && (
                <form onSubmit={handleConfirmarCodigoLocal} className="mt-5 space-y-4">
                  {aviso && (
                    <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/12 p-3 text-xs text-cyan-800 dark:text-cyan-200">
                      <div>{aviso}</div>
                      {codigoGeradoLocal && (
                        <div className="mt-1.5 font-mono-num text-sm font-bold">
                          Código: {codigoGeradoLocal}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Código de 6 dígitos
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={codigoDigitado}
                      onChange={(e) => setCodigoDigitado(e.target.value)}
                      required
                      placeholder="000000"
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 font-mono-num text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      Nova senha (mínimo 6 caracteres)
                    </label>
                    <input
                      type="password"
                      value={novaSenha}
                      onChange={(e) => setNovaSenha(e.target.value)}
                      required
                      minLength={6}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                    />
                  </div>

                  {erro && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/12 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                      {erro}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={processando}
                    className="hc-btn-primary min-h-[48px] w-full rounded-xl px-5 py-3 text-sm disabled:opacity-60"
                  >
                    {processando ? 'Salvando...' : 'Redefinir senha e entrar'}
                  </button>
                </form>
              )}
            </>
          )}

          {modoEfetivo === 'nova_senha' && (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[var(--hc-text)]">
                  Definir nova senha
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Digite a nova senha para concluir a recuperação da sua conta Supabase.
                </p>
              </div>

              <form onSubmit={handleSalvarNovaSenhaSupabase} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                    Nova senha (mínimo 6 caracteres)
                  </label>
                  <input
                    type="password"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    required
                    minLength={6}
                    className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                    Confirmar nova senha
                  </label>
                  <input
                    type="password"
                    value={confirmarNovaSenha}
                    onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                    required
                    minLength={6}
                    className="min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80"
                  />
                </div>

                {erro && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/12 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                    {erro}
                  </div>
                )}

                <div className="flex gap-2.5">
                  {onCancelarRecuperacao && (
                    <button
                      type="button"
                      onClick={onCancelarRecuperacao}
                      className="hc-btn-secondary min-h-[48px] rounded-xl px-4 py-3 text-sm font-medium"
                    >
                      Cancelar
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={processando}
                    className="hc-btn-primary min-h-[48px] flex-1 rounded-xl px-5 py-3 text-sm disabled:opacity-60"
                  >
                    {processando ? 'Salvando...' : 'Salvar nova senha'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-[var(--hc-text-muted)]">
        HidroCampo · Backend Supabase com armazenamento local de reserva offline
      </footer>
    </div>
  );
}
