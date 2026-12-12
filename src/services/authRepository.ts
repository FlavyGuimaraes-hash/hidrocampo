export interface AuthUser {
  id: string;
  nome: string;
  email: string;
  papel: 'pesquisador' | 'coordenador';
  criado_em: string;
}

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  mensagem?: string;
  codigoRecuperacaoLocal?: string;
}

/**
 * Interface única de autenticação.
 * Preparada para substituição direta por SupabaseAuthRepository
 * (supabase.auth.signInWithPassword, signUp, signOut, resetPasswordForEmail).
 */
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

/**
 * Implementação local offline via localStorage.
 * Nunca armazena senhas em texto puro: utiliza salt + SHA-256 para verificação local.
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

    localStorage.setItem(SESSION_KEY, JSON.stringify(registro.user));
    return { ok: true, user: registro.user };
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
        'Código de recuperação gerado em modo local (sem servidor de e-mail conectado).',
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
    usuarios[idx] = {
      user: registro.user,
      salt: novoSalt,
      verifier_sha256: novoVerifier,
    };
    this.salvarUsuarios(usuarios);
    localStorage.setItem(SESSION_KEY, JSON.stringify(registro.user));

    return {
      ok: true,
      user: registro.user,
      mensagem: 'Senha redefinida com sucesso.',
    };
  }
}

export const authRepository: AuthRepository = new LocalAuthRepository();
