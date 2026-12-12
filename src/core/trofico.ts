export type NivelTrofico =
  | 'ultraoligotrofico'
  | 'oligotrofico'
  | 'mesotrofico'
  | 'eutrofico'
  | 'supereutrofico'
  | 'hipereutrofico'
  | 'indisponivel';

export interface ClassificacaoTrofica {
  nivel: NivelTrofico;
  rotulo: string;
  faixa: string;
  descricao: string;
}

/**
 * Classificação indicativa de estado trófico por Clorofila-a (µg/L)
 * Referência: Lamparelli (2004) / CETESB para ambientes tropicais.
 */
export function classificarEstadoTrofico(
  clorofilaA: number | null | undefined,
): ClassificacaoTrofica {
  if (clorofilaA === null || clorofilaA === undefined || Number.isNaN(clorofilaA)) {
    return {
      nivel: 'indisponivel',
      rotulo: 'Sem medição',
      faixa: '—',
      descricao: 'Informe as absorbâncias para classificar o estado trófico.',
    };
  }

  const valor = Math.max(0, clorofilaA);

  if (valor <= 1.17) {
    return {
      nivel: 'ultraoligotrofico',
      rotulo: 'Ultraoligotrófico',
      faixa: '≤ 1,17 µg/L',
      descricao: 'Produtividade primária muito baixa e águas com baixa biomassa fitoplanctônica.',
    };
  }
  if (valor <= 3.24) {
    return {
      nivel: 'oligotrofico',
      rotulo: 'Oligotrófico',
      faixa: '1,18 a 3,24 µg/L',
      descricao: 'Águas limpas de baixa produtividade biológica e baixo aporte de nutrientes.',
    };
  }
  if (valor <= 11.03) {
    return {
      nivel: 'mesotrofico',
      rotulo: 'Mesotrófico',
      faixa: '3,25 a 11,03 µg/L',
      descricao: 'Produtividade intermediária com possível enriquecimento moderado por nutrientes.',
    };
  }
  if (valor <= 30.55) {
    return {
      nivel: 'eutrofico',
      rotulo: 'Eutrófico',
      faixa: '11,04 a 30,55 µg/L',
      descricao: 'Alta produtividade primária e elevada concentração de biomassa algal.',
    };
  }
  if (valor <= 69.05) {
    return {
      nivel: 'supereutrofico',
      rotulo: 'Supereutrófico',
      faixa: '30,56 a 69,05 µg/L',
      descricao: 'Enriquecimento severo por nutrientes e risco elevado de florações.',
    };
  }
  return {
    nivel: 'hipereutrofico',
    rotulo: 'Hipereutrófico',
    faixa: '> 69,05 µg/L',
    descricao: 'Ambiente fortemente impactado por eutrofização e florações intensas.',
  };
}
