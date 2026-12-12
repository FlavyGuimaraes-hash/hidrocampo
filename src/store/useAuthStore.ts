import { useEffect, useState } from 'react';
import { AuthUser, authRepository } from '../services/authRepository';

export function useAuthStore() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);

  useEffect(() => {
    let ativo = true;
    authRepository.getSession().then((sessao) => {
      if (ativo) {
        setUser(sessao);
        setCarregandoSessao(false);
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  const entrar = async (email: string, senha: string) => {
    const res = await authRepository.signIn(email, senha);
    if (res.ok && res.user) {
      setUser(res.user);
    }
    return res;
  };

  const cadastrar = async (nome: string, email: string, senha: string) => {
    const res = await authRepository.signUp(nome, email, senha);
    if (res.ok && res.user) {
      setUser(res.user);
    }
    return res;
  };

  const sair = async () => {
    await authRepository.signOut();
    setUser(null);
  };

  const solicitarRecuperacao = async (email: string) => {
    return authRepository.requestPasswordReset(email);
  };

  const redefinirSenha = async (
    email: string,
    codigo: string,
    novaSenha: string,
  ) => {
    const res = await authRepository.confirmPasswordReset(email, codigo, novaSenha);
    if (res.ok && res.user) {
      setUser(res.user);
    }
    return res;
  };

  return {
    user,
    carregandoSessao,
    entrar,
    cadastrar,
    sair,
    solicitarRecuperacao,
    redefinirSenha,
  };
}
