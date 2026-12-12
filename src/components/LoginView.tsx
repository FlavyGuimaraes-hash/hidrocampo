import {
  ArrowLeft,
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
import { AuthResult } from '../services/authRepository';
import { LogoHidroCampo } from './LogoHidroCampo';
import { StatusSync } from './StatusSync';

interface LoginViewProps {
  temaEscuro: boolean;
  onAlternarTema: () => void;
  onEntrar: (email: string, senha: string) => Promise<AuthResult>;
  onCadastrar: (nome: string, email: string, senha: string) => Promise<AuthResult>;
  onSolicitarRecuperacao: (email: string) => Promise<AuthResult>;
  onRedefinirSenha: (
    email: string,
    codigo: string,
    novaSenha: string,
  ) => Promise<AuthResult>;
}

type ModoLogin = 'entrar' | 'cadastrar' | 'recuperar';

export function LoginView({
  temaEscuro,
  onAlternarTema,
  onEntrar,
  onCadastrar,
  onSolicitarRecuperacao,
  onRedefinirSenha,
}: LoginViewProps) {
  const [modo, setModo] = useState<ModoLogin>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('campo@hidrocampo.local');
  const [senha, setSenha] = useState('hidrocampo');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [etapaRecuperacao, setEtapaRecuperacao] = useState<'email' | 'codigo'>('email');
  const [codigoDigitado, setCodigoDigitado] = useState('');
  const [codigoGeradoLocal, setCodigoGeradoLocal] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState('');

  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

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
    }
  };

  const handleSolicitarCodigo = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    setProcessando(true);
    const res = await onSolicitarRecuperacao(email);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'E-mail não encontrado.');
      return;
    }
    setCodigoGeradoLocal(res.codigoRecuperacaoLocal ?? null);
    setAviso(
      res.mensagem ??
        'Código de recuperação gerado. Insira abaixo para redefinir sua senha.',
    );
    setEtapaRecuperacao('codigo');
  };

  const handleConfirmarNovaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagens();
    setProcessando(true);
    const res = await onRedefinirSenha(email, codigoDigitado, novaSenha);
    setProcessando(false);
    if (!res.ok) {
      setErro(res.mensagem ?? 'Não foi possível redefinir a senha.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--hc-bg)] px-4 py-6 text-[var(--hc-text)] sm:px-6">
      {/* Barra superior minimalista */}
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
          {modo === 'entrar' && (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[var(--hc-text)]">
                  Acessar caderno de campo
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Autenticação local offline pronta para migração ao Supabase Auth.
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
                      placeholder="campo@hidrocampo.local"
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
                      Recuperar senha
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

              <div className="mt-5 rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-3 text-xs text-[var(--hc-text-muted)] dark:bg-[#0B1F2A]/60">
                <div>
                  Acesso local padrão:{' '}
                  <span className="font-mono-num font-semibold text-[var(--hc-text)]">
                    campo@hidrocampo.local
                  </span>{' '}
                  · senha{' '}
                  <span className="font-mono-num font-semibold text-[var(--hc-text)]">
                    hidrocampo
                  </span>
                </div>
              </div>

              <div className="mt-5 border-t border-[var(--hc-border-subtle)] pt-4 text-center text-xs text-[var(--hc-text-muted)]">
                Ainda não tem usuário local?{' '}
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
                  Criar conta
                </button>
              </div>
            </>
          )}

          {modo === 'cadastrar' && (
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
                  Criar conta local
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  Cadastre seu perfil de campo neste dispositivo.
                </p>
              </div>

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
                  <span>{processando ? 'Criando conta...' : 'Criar conta e entrar'}</span>
                </button>
              </form>
            </>
          )}

          {modo === 'recuperar' && (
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
                  Recuperar senha
                </h1>
                <p className="text-xs text-[var(--hc-text-muted)]">
                  {etapaRecuperacao === 'email'
                    ? 'Informe o e-mail da conta para gerar um código de redefinição.'
                    : 'Digite o código gerado e defina sua nova senha.'}
                </p>
              </div>

              {etapaRecuperacao === 'email' ? (
                <form onSubmit={handleSolicitarCodigo} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
                      E-mail cadastrado
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="campo@hidrocampo.local"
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
                    {processando ? 'Gerando código...' : 'Gerar código de recuperação'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmarNovaSenha} className="mt-5 space-y-4">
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
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-[var(--hc-text-muted)]">
        HidroCampo · Armazenamento local offline pronto para integração Supabase
      </footer>
    </div>
  );
}
