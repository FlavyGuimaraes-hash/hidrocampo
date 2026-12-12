import {
  ClasseConama,
  ColetaCampo,
  ConfiguracaoConama,
  EnquadramentoConama,
  LimitesParametroAgua,
  ResultadoParametroConama,
  SemaforoConama,
  TipoAgua,
} from '../types/hidrocampo';
import { formatarNumeroPtBr } from './formatters';

export const AVISO_RESOLUCAO_VIGENTE =
  'Enquadramento indicativo baseado na Resolução CONAMA nº 357/2005. Confirme a classe específica do corpo hídrico e eventuais atualizações na resolução vigente.';

export const CONFIGURACAO_CONAMA_PADRAO: ConfiguracaoConama = {
  doce: {
    ph_min: 6.0,
    ph_max: 9.0,
    od_min: 5.0,
    salinidade_min: null,
    salinidade_max: 0.5,
    clorofila_max: 30.0,
    referencia_classe: 'Água Doce — Classe 2 (CONAMA 357/2005, Art. 15)',
  },
  salobra: {
    ph_min: 6.5,
    ph_max: 8.5,
    od_min: 5.0,
    salinidade_min: 0.5,
    salinidade_max: 30.0,
    clorofila_max: null,
    referencia_classe: 'Água Salobra — Classe 1 (CONAMA 357/2005, Art. 21)',
  },
  salina: {
    ph_min: 6.5,
    ph_max: 8.5,
    od_min: 6.0,
    salinidade_min: 30.0,
    salinidade_max: null,
    clorofila_max: null,
    referencia_classe: 'Água Salina — Classe 1 (CONAMA 357/2005, Art. 18)',
  },
  classes_adicionais: [],
};

export const MODELOS_CLASSE_CONAMA: Omit<ClasseConama, 'id'>[] = [
  {
    tipo_agua: 'doce',
    referencia_classe: 'Água Doce — Classe 1 (CONAMA 357/2005, Art. 14)',
    ph_min: 6.0,
    ph_max: 9.0,
    od_min: 6.0,
    salinidade_min: null,
    salinidade_max: 0.5,
    clorofila_max: 10.0,
  },
  {
    tipo_agua: 'doce',
    referencia_classe: 'Água Doce — Classe 3 (CONAMA 357/2005, Art. 16)',
    ph_min: 6.0,
    ph_max: 9.0,
    od_min: 4.0,
    salinidade_min: null,
    salinidade_max: 0.5,
    clorofila_max: 60.0,
  },
  {
    tipo_agua: 'salobra',
    referencia_classe: 'Água Salobra — Classe 2 (CONAMA 357/2005, Art. 22)',
    ph_min: 6.5,
    ph_max: 8.5,
    od_min: 4.0,
    salinidade_min: 0.5,
    salinidade_max: 30.0,
    clorofila_max: null,
  },
  {
    tipo_agua: 'salina',
    referencia_classe: 'Água Salina — Classe 2 (CONAMA 357/2005, Art. 19)',
    ph_min: 6.5,
    ph_max: 8.5,
    od_min: 5.0,
    salinidade_min: 30.0,
    salinidade_max: null,
    clorofila_max: null,
  },
];

function avaliarFaixa(
  valor: number | null,
  min: number | null,
  max: number | null,
  inclusivoMin = true,
  inclusivoMax = true,
): SemaforoConama {
  if (min === null && max === null) return 'sem_padrao';
  if (valor === null || Number.isNaN(valor)) return 'sem_padrao';

  if (min !== null) {
    if (inclusivoMin ? valor < min : valor <= min) return 'nao_atende';
  }
  if (max !== null) {
    if (inclusivoMax ? valor > max : valor >= max) return 'nao_atende';
  }
  return 'atende';
}

function textoCriterio(
  min: number | null,
  max: number | null,
  unidade: string,
  casas = 1,
): string {
  const sufixo = unidade ? ` ${unidade}` : '';
  if (min === null && max === null) return 'Sem padrão numérico fixo';
  if (min !== null && max !== null) {
    return `${formatarNumeroPtBr(min, casas)} a ${formatarNumeroPtBr(max, casas)}${sufixo}`;
  }
  if (min !== null) return `≥ ${formatarNumeroPtBr(min, casas)}${sufixo}`;
  return `≤ ${formatarNumeroPtBr(max, casas)}${sufixo}`;
}

export function obterLimitesConama(
  tipoAgua: TipoAgua,
  config: ConfiguracaoConama = CONFIGURACAO_CONAMA_PADRAO,
  classeConamaId?: string,
): LimitesParametroAgua {
  if (classeConamaId) {
    const custom = config.classes_adicionais?.find((c) => c.id === classeConamaId);
    if (custom) return custom;
  }
  return config[tipoAgua];
}

export function avaliarEnquadramentoConama(
  tipoAgua: TipoAgua,
  valores: Pick<
    ColetaCampo,
    'ph' | 'oxigenio_dissolvido' | 'salinidade_psu' | 'clorofila_a'
  >,
  config: ConfiguracaoConama = CONFIGURACAO_CONAMA_PADRAO,
  classeConamaId?: string,
): EnquadramentoConama {
  const limites: LimitesParametroAgua = obterLimitesConama(
    tipoAgua,
    config,
    classeConamaId,
  );

  const itens: ResultadoParametroConama[] = [
    {
      parametro: 'ph',
      rotulo: 'pH',
      unidade: '',
      valor: valores.ph,
      criterio_texto: textoCriterio(limites.ph_min, limites.ph_max, '', 1),
      status: avaliarFaixa(valores.ph, limites.ph_min, limites.ph_max),
    },
    {
      parametro: 'oxigenio_dissolvido',
      rotulo: 'Oxigênio Dissolvido (OD)',
      unidade: 'mg/L',
      valor: valores.oxigenio_dissolvido,
      criterio_texto: textoCriterio(limites.od_min, null, 'mg/L', 1),
      status: avaliarFaixa(valores.oxigenio_dissolvido, limites.od_min, null),
    },
    {
      parametro: 'salinidade',
      rotulo: 'Salinidade',
      unidade: '‰',
      valor: valores.salinidade_psu,
      criterio_texto:
        tipoAgua === 'salobra'
          ? '> 0,5 a < 30,0 ‰'
          : textoCriterio(limites.salinidade_min, limites.salinidade_max, '‰', 1),
      status:
        tipoAgua === 'salobra'
          ? avaliarFaixa(
              valores.salinidade_psu,
              limites.salinidade_min,
              limites.salinidade_max,
              false,
              false,
            )
          : avaliarFaixa(
              valores.salinidade_psu,
              limites.salinidade_min,
              limites.salinidade_max,
            ),
    },
    {
      parametro: 'clorofila_a',
      rotulo: 'Clorofila-a',
      unidade: 'µg/L',
      valor: valores.clorofila_a,
      criterio_texto: textoCriterio(null, limites.clorofila_max, 'µg/L', 1),
      status: avaliarFaixa(valores.clorofila_a, null, limites.clorofila_max),
    },
  ];

  const algumNaoAtende = itens.some((i) => i.status === 'nao_atende');
  const algumAtende = itens.some((i) => i.status === 'atende');

  const geral: SemaforoConama = algumNaoAtende
    ? 'nao_atende'
    : algumAtende
      ? 'atende'
      : 'sem_padrao';

  return {
    tipo_agua: tipoAgua,
    referencia_classe: limites.referencia_classe,
    geral,
    itens,
  };
}

export function rotuloSemaforo(status: SemaforoConama): string {
  switch (status) {
    case 'atende':
      return 'Atende';
    case 'nao_atende':
      return 'Não atende';
    case 'sem_padrao':
      return 'Sem padrão';
  }
}

export function rotuloTipoAgua(tipo: TipoAgua): string {
  switch (tipo) {
    case 'doce':
      return 'Água Doce';
    case 'salobra':
      return 'Água Salobra';
    case 'salina':
      return 'Água Salina';
  }
}
