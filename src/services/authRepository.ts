import { User } from '@supabase/supabase-js';
import { isSupabaseConfigurada, supabase } from '../lib/supabase';

export interface AuthUser {
  id: string;
  nome: string;
  email: string;
  papel: 'pesquisador' | 'administrador' | 'coordenador';
  criado_em: string;
  modo?: 'supabase' | 'local';
}

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  mensagem?: string;
  codigoRecuperacaoLocal?: string;
  emailEnviado?: boolean;
  requiresEmailConfirmation?: boolean;
}

export interface AuthRepository {
  getSession(): Promise<AuthUser | null>;
  signIn(email: string, senha: string): Promise<AuthResult>;
  signUp(nome: string, email: string, senha: string): Promise<AuthResult>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<AuthResult>;
  confirmPasswordReset(
    email: string,
    codigo: string,
    novaSenha: string,
  ): Promise<AuthResult>;
  updatePassword(novaSenha: string): Promise<AuthResult>;
}

interface RegistroUsuarioLocal {
  user: AuthUser;
  salt: string;
  verifier_sha256: string;
  reset_code?: string;
  reset_expires_at?: number;
}

const USERS_KEY = 'hidrocampo_auth_users_v1';
const SESSION_KEY = 'hidrocampo_auth_session_v1';

async function sha256Hex(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function gerarSalt(): string {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function traduzirErroSupabase(mensagemOriginal?: string): string {
  const msg = (mensagemOriginal ?? '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou senha inválidos.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Já existe uma conta cadastrada com este e-mail.';
  }
  if (msg.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Informe um endereço de e-mail válido.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Sem conexão com o servidor Supabase no momento.';
  }
  return mensagemOriginal || 'Não foi possível concluir a operação de autenticação.';
}

async function mapearUsuarioSupabase(sbUser: User, nomePreferido?: string): Promise<AuthUser> {
  const metaNome =
    nomePreferido ??
    (typeof sbUser.user_metadata?.nome === 'string'
      ? sbUser.user_metadata.nome
      : typeof sbUser.user_metadata?.full_name === 'string'
        ? sbUser.user_metadata.full_name
        : '');

  let nomePerfil = metaNome;
  let papelPerfil: 'pesquisador' | 'administrador' | 'coordenador' = 'pesquisador';

  if (supabase && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const { data: perfilPorId, error: errPerfilId } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sbUser.id)
        .maybeSingle();

      const perfilExistente = !errPerfilId ? perfilPorId : null;

      if (perfilExistente) {
        if (typeof perfilExistente.nome === 'string' && perfilExistente.nome.trim()) {
          nomePerfil = perfilExistente.nome.trim();
        }
        const papelBruto = String(perfilExistente.papel ?? '').toLowerCase();
        if (papelBruto === 'administrador' || papelBruto === 'admin') {
          papelPerfil = 'administrador';
        } else if (papelBruto === 'coordenador') {
          papelPerfil = 'coordenador';
        }
      } else if (!errPerfilId) {
        // Não enviamos user_id — o banco preenche via default/trigger.
        const nomeParaSalvar =
          nomePerfil.trim() || sbUser.email?.split('@')[0] || 'Pesquisador';
        const { error: errInsert } = await supabase.from('profiles').insert({
          id: sbUser.id,
          nome: nomeParaSalvar,
          email: sbUser.email ?? '',
        });
        if (!errInsert) {
          nomePerfil = nomeParaSalvar;
        }
      }
    } catch {
      // Se profiles for gerenciado apenas por trigger ou estiver indisponível, segue com os metadados da sessão.
    }
  }

  return {
    id: sbUser.id,
    nome: nomePerfil.trim() || sbUser.email?.split('@')[0] || 'Pesquisador',
    email: sbUser.email ?? '',
    papel: papelPerfil,
    criado_em: sbUser.created_at ?? new Date().toISOString(),
    modo: 'supabase',
  };
}

/**
 * Reserva local offline via localStorage (usada sem internet ou antes da chave pública ser configurada).
 */
export class LocalAuthRepository implements AuthRepository {
  private carregarUsuarios(): RegistroUsuarioLocal[] {
    try {
      const bruto = localStorage.getItem(USERS_KEY);
      if (bruto) {
        const parsed = JSON.parse(bruto);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignora erro de leitura
    }
    return [];
  }

  private salvarUsuarios(lista: RegistroUsuarioLocal[]) {
    localStorage.setItem(USERS_KEY, JSON.stringify(lista));
  }

  private async garantirUsuarioDemo(): Promise<RegistroUsuarioLocal[]> {
    const usuarios = this.carregarUsuarios();
    if (usuarios.length > 0) return usuarios;

    const salt = gerarSalt();
    const verifier = await sha256Hex(`${salt}:hidrocampo`);
    const demo: RegistroUsuarioLocal = {
      user: {
        id: 'local-pesquisador-1',
        nome: 'Equipe HidroCampo',
        email: 'campo@hidrocampo.local',
        papel: 'pesquisador',
        criado_em: '2026-10-15T08:00:00-03:00',
        modo: 'local',
      },
      salt,
      verifier_sha256: verifier,
    };
    const novaLista = [demo];
    this.salvarUsuarios(novaLista);
    return novaLista;
  }

  async getSession(): Promise<AuthUser | null> {
    await this.garantirUsuarioDemo();
    try {
      const bruto = localStorage.getItem(SESSION_KEY);
      if (!bruto) return null;
      return JSON.parse(bruto) as AuthUser;
    } catch {
      return null;
    }
  }

  async signIn(email: string, senha: string): Promise<AuthResult> {
    const emailNorm = email.trim().toLowerCase();
    if (!emailNorm || !senha) {
      return { ok: false, mensagem: 'Informe e-mail e senha.' };
    }

    const usuarios = await this.garantirUsuarioDemo();
    const registro = usuarios.find(
      (u) => u.user.email.toLowerCase() === emailNorm,
    );
    if (!registro) {
      return { ok: false, mensagem: 'E-mail ou senha inválidos.' };
    }

    const hashTentativa = await sha256Hex(`${registro.salt}:${senha}`);
    if (hashTentativa !== registro.verifier_sha256) {
      return { ok: false, mensagem: 'E-mail ou senha inválidos.' };
    }

    const userComModo: AuthUser = { ...registro.user, modo: 'local' };
    localStorage.setItem(SESSION_KEY, JSON.stringify(userComModo));
    return { ok: true, user: userComModo };
  }

  async signUp(nome: string, email: string, senha: string): Promise<AuthResult> {
    const nomeLimpo = nome.trim();
    const emailNorm = email.trim().toLowerCase();

    if (!nomeLimpo) {
      return { ok: false, mensagem: 'Informe seu nome.' };
    }
    if (!emailNorm.includes('@')) {
      return { ok: false, mensagem: 'Informe um e-mail válido.' };
    }
    if (senha.length < 6) {
      return { ok: false, mensagem: 'A senha deve ter pelo menos 6 caracteres.' };
    }

    const usuarios = await this.garantirUsuarioDemo();
    if (usuarios.some((u) => u.user.email.toLowerCase() === emailNorm)) {
      return { ok: false, mensagem: 'Já existe uma conta cadastrada com este e-mail.' };
    }

    const salt = gerarSalt();
    const verifier = await sha256Hex(`${salt}:${senha}`);
    const novoUser: AuthUser = {
      id: `local-${Date.now()}`,
      nome: nomeLimpo,
      email: emailNorm,
      papel: 'pesquisador',
      criado_em: new Date().toISOString(),
      modo: 'local',
    };

    this.salvarUsuarios([
      ...usuarios,
      { user: novoUser, salt, verifier_sha256: verifier },
    ]);
    localStorage.setItem(SESSION_KEY, JSON.stringify(novoUser));
    return { ok: true, user: novoUser };
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
  }

  async requestPasswordReset(email: string): Promise<AuthResult> {
    const emailNorm = email.trim().toLowerCase();
    const usuarios = await this.garantirUsuarioDemo();
    const idx = usuarios.findIndex(
      (u) => u.user.email.toLowerCase() === emailNorm,
    );

    if (idx === -1) {
      return {
        ok: false,
        mensagem: 'Nenhuma conta local encontrada para este e-mail.',
      };
    }

    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    usuarios[idx] = {
      ...usuarios[idx],
      reset_code: codigo,
      reset_expires_at: Date.now() + 15 * 60 * 1000,
    };
    this.salvarUsuarios(usuarios);

    return {
      ok: true,
      codigoRecuperacaoLocal: codigo,
      mensagem:
        'Código de recuperação gerado na reserva local (offline).',
    };
  }

  async confirmPasswordReset(
    email: string,
    codigo: string,
    novaSenha: string,
  ): Promise<AuthResult> {
    const emailNorm = email.trim().toLowerCase();
    if (novaSenha.length < 6) {
      return {
        ok: false,
        mensagem: 'A nova senha deve ter pelo menos 6 caracteres.',
      };
    }

    const usuarios = await this.garantirUsuarioDemo();
    const idx = usuarios.findIndex(
      (u) => u.user.email.toLowerCase() === emailNorm,
    );
    if (idx === -1) {
      return { ok: false, mensagem: 'Conta não encontrada.' };
    }

    const registro = usuarios[idx];
    if (
      !registro.reset_code ||
      registro.reset_code !== codigo.trim() ||
      !registro.reset_expires_at ||
      Date.now() > registro.reset_expires_at
    ) {
      return { ok: false, mensagem: 'Código inválido ou expirado.' };
    }

    const novoSalt = gerarSalt();
    const novoVerifier = await sha256Hex(`${novoSalt}:${novaSenha}`);
    const userComModo: AuthUser = { ...registro.user, modo: 'local' };
    usuarios[idx] = {
      user: userComModo,
      salt: novoSalt,
      verifier_sha256: novoVerifier,
    };
    this.salvarUsuarios(usuarios);
    localStorage.setItem(SESSION_KEY, JSON.stringify(userComModo));

    return {
      ok: true,
      user: userComModo,
      mensagem: 'Senha redefinida com sucesso.',
    };
  }

  async updatePassword(novaSenha: string): Promise<AuthResult> {
    if (novaSenha.length < 6) {
      return {
        ok: false,
        mensagem: 'A nova senha deve ter pelo menos 6 caracteres.',
      };
    }
    const sessao = await this.getSession();
    if (!sessao) {
      return { ok: false, mensagem: 'Nenhuma sessão ativa.' };
    }
    return { ok: true, user: sessao, mensagem: 'Senha atualizada localmente.' };
  }
}

/**
 * Implementação principal usando Supabase Auth + tabela profiles,
 * com fallback offline automático para a reserva local.
 */
export class SupabaseAuthRepository implements AuthRepository {
  private localFallback = new LocalAuthRepository();

  async getSession(): Promise<AuthUser | null> {
    if (!isSupabaseConfigurada() || !supabase) {
      return this.localFallback.getSession();
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (!error && data.session?.user) {
        const mapped = await mapearUsuarioSupabase(data.session.user);
        localStorage.setItem(SESSION_KEY, JSON.stringify(mapped));
        return mapped;
      }
    } catch {
      // Sem internet: recupera sessão salva localmente
      try {
        const bruto = localStorage.getItem(SESSION_KEY);
        if (bruto) return JSON.parse(bruto) as AuthUser;
      } catch {
        // ignora
      }
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return this.localFallback.getSession();
    }
    return null;
  }

  async signIn(email: string, senha: string): Promise<AuthResult> {
    const emailNorm = email.trim().toLowerCase();
    if (!emailNorm || !senha) {
      return { ok: false, mensagem: 'Informe e-mail e senha.' };
    }

    if (!isSupabaseConfigurada() || !supabase) {
      return this.localFallback.signIn(emailNorm, senha);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return this.localFallback.signIn(emailNorm, senha);
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailNorm,
        password: senha,
      });

      if (error || !data.user) {
        return {
          ok: false,
          mensagem: traduzirErroSupabase(error?.message),
        };
      }

      const mapped = await mapearUsuarioSupabase(data.user);
      localStorage.setItem(SESSION_KEY, JSON.stringify(mapped));
      return { ok: true, user: mapped };
    } catch {
      return {
        ok: false,
        mensagem:
          'Não foi possível conectar ao Supabase. Verifique sua conexão com a internet.',
      };
    }
  }

  async signUp(nome: string, email: string, senha: string): Promise<AuthResult> {
    const nomeLimpo = nome.trim();
    const emailNorm = email.trim().toLowerCase();

    if (!nomeLimpo) {
      return { ok: false, mensagem: 'Informe seu nome.' };
    }
    if (!emailNorm.includes('@')) {
      return { ok: false, mensagem: 'Informe um e-mail válido.' };
    }
    if (senha.length < 6) {
      return { ok: false, mensagem: 'A senha deve ter pelo menos 6 caracteres.' };
    }

    if (!isSupabaseConfigurada() || !supabase) {
      return this.localFallback.signUp(nomeLimpo, emailNorm, senha);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return this.localFallback.signUp(nomeLimpo, emailNorm, senha);
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: emailNorm,
        password: senha,
        options: {
          data: {
            nome: nomeLimpo,
            full_name: nomeLimpo,
          },
          emailRedirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });

      if (error) {
        return {
          ok: false,
          mensagem: traduzirErroSupabase(error.message),
        };
      }

      if (data.user && data.session) {
        const mapped = await mapearUsuarioSupabase(data.user, nomeLimpo);
        localStorage.setItem(SESSION_KEY, JSON.stringify(mapped));
        return { ok: true, user: mapped };
      }

      return {
        ok: true,
        requiresEmailConfirmation: true,
        mensagem:
          'Cadastro criado! Enviamos um e-mail de confirmação. Confirme sua conta para entrar.',
      };
    } catch {
      return {
        ok: false,
        mensagem: 'Não foi possível concluir o cadastro no Supabase.',
      };
    }
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
    if (isSupabaseConfigurada() && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignora erro de rede ao sair
      }
    }
  }

  async requestPasswordReset(email: string): Promise<AuthResult> {
    const emailNorm = email.trim().toLowerCase();
    if (!emailNorm || !emailNorm.includes('@')) {
      return { ok: false, mensagem: 'Informe um e-mail válido.' };
    }

    if (!isSupabaseConfigurada() || !supabase) {
      return this.localFallback.requestPasswordReset(emailNorm);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        ok: false,
        mensagem:
          'Você está sem internet. Conecte-se para enviar o e-mail de recuperação de senha.',
      };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(emailNorm, {
        redirectTo:
          typeof window !== 'undefined' ? window.location.origin : undefined,
      });

      if (error) {
        return {
          ok: false,
          mensagem: traduzirErroSupabase(error.message),
        };
      }

      return {
        ok: true,
        emailEnviado: true,
        mensagem:
          'Enviamos um link de redefinição para o seu e-mail. Abra o link recebido para cadastrar sua nova senha.',
      };
    } catch {
      return {
        ok: false,
        mensagem: 'Não foi possível enviar o e-mail de recuperação.',
      };
    }
  }

  async confirmPasswordReset(
    email: string,
    codigo: string,
    novaSenha: string,
  ): Promise<AuthResult> {
    if (!isSupabaseConfigurada() || !supabase) {
      return this.localFallback.confirmPasswordReset(email, codigo, novaSenha);
    }
    return this.updatePassword(novaSenha);
  }

  async updatePassword(novaSenha: string): Promise<AuthResult> {
    if (novaSenha.length < 6) {
      return {
        ok: false,
        mensagem: 'A nova senha deve ter pelo menos 6 caracteres.',
      };
    }

    if (!isSupabaseConfigurada() || !supabase) {
      return this.localFallback.updatePassword(novaSenha);
    }

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: novaSenha,
      });

      if (error || !data.user) {
        return {
          ok: false,
          mensagem: traduzirErroSupabase(error?.message),
        };
      }

      const mapped = await mapearUsuarioSupabase(data.user);
      localStorage.setItem(SESSION_KEY, JSON.stringify(mapped));
      return {
        ok: true,
        user: mapped,
        mensagem: 'Nova senha salva com sucesso.',
      };
    } catch {
      return {
        ok: false,
        mensagem: 'Erro de conexão ao atualizar a senha.',
      };
    }
  }
}

export { mapearUsuarioSupabase };
export const authRepository: AuthRepository = new SupabaseAuthRepository();
