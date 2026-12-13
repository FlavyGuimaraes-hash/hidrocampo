import { useEffect, useState } from 'react';
import { isSupabaseConfigurada, supabase } from '../lib/supabase';
import {
  AuthUser,
  authRepository,
  mapearUsuarioSupabase,
} from '../services/authRepository';

export function useAuthStore() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [emRecuperacaoSenha, setEmRecuperacaoSenha] = useState(false);

  useEffect(() => {
    let ativo = true;

    authRepository.getSession().then((sessao) => {
      if (ativo) {
        setUser(sessao);
        setCarregandoSessao(false);
      }
    });

    if (!isSupabaseConfigurada() || !supabase) {
      return () => {
        ativo = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!ativo) return;

      if (event === 'PASSWORD_RECOVERY') {
        setEmRecuperacaoSenha(true);
      }

      if (event === 'SIGNED_OUT') {
        setUser(null);
        setEmRecuperacaoSenha(false);
        return;
      }

      if (session?.user) {
        const mapped = await mapearUsuarioSupabase(session.user);
        if (ativo) setUser(mapped);
      }
    });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  const entrar = async (email: string, senha: string) => {
    const res = await authRepository.signIn(email, senha);
    if (res.ok && res.user) {
      setUser(res.user);
      setEmRecuperacaoSenha(false);
    }
    return res;
  };

  const cadastrar = async (nome: string, email: string, senha: string) => {
    const res = await authRepository.signUp(nome, email, senha);
    if (res.ok && res.user) {
      setUser(res.user);
      setEmRecuperacaoSenha(false);
    }
    return res;
  };

  const sair = async () => {
    await authRepository.signOut();
    setUser(null);
    setEmRecuperacaoSenha(false);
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
      setEmRecuperacaoSenha(false);
    }
    return res;
  };

  const atualizarNovaSenha = async (novaSenha: string) => {
    const res = await authRepository.updatePassword(novaSenha);
    if (res.ok && res.user) {
      setUser(res.user);
      setEmRecuperacaoSenha(false);
    }
    return res;
  };

  const cancelarRecuperacao = () => {
    setEmRecuperacaoSenha(false);
  };

  return {
    user,
    carregandoSessao,
    emRecuperacaoSenha,
    entrar,
    cadastrar,
    sair,
    solicitarRecuperacao,
    redefinirSenha,
    atualizarNovaSenha,
    cancelarRecuperacao,
  };
}
