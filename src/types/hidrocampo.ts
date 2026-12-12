export type TipoAgua = 'doce' | 'salobra' | 'salina';

export type MareTipo = 'enchente' | 'vazante' | 'preamar' | 'baixa_mar';

export type PeriodoTipo = 'manha' | 'tarde' | 'noite';

export type StatusColeta = 'parcial' | 'concluida';

export interface PontoMonitoramento {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  latitude: number;
  longitude: number;
  tipo_agua: TipoAgua;
  classe_conama_id?: string;
  criado_em: string;
}

export interface ColetaCampo {
  id: string;
  ponto_id: string;
  campanha_nome: string;
  data_hora: string; // ISO string
  mare: MareTipo;
  periodo: PeriodoTipo;
  status: StatusColeta;
  observacoes: string;
  fotos_base64: string[];
  temperatura_c: number | null;
  salinidade_psu: number | null;
  ph: number | null;
  oxigenio_dissolvido: number | null;
  saturacao_o2: number | null;
  condutividade_us_cm: number | null;
  secchi_m: number | null;
  a630: number | null;
  a645: number | null;
  a665: number | null;
  a750: number | null;
  v1_ml: number | null;
  v2_l: number | null;
  caminho_optico: number | null;
  clorofila_a: number | null;
  atualizado_em: string;
}

export interface EquacaoClorofilaConfig {
  coef_665: number; // 11.6
  coef_645: number; // 1.31
  coef_630: number; // 0.14
  coef_750: number; // 1.0
}

export interface LimitesParametroAgua {
  ph_min: number | null;
  ph_max: number | null;
  od_min: number | null;
  salinidade_min: number | null;
  salinidade_max: number | null;
  clorofila_max: number | null;
  referencia_classe: string;
}

export interface ClasseConama extends LimitesParametroAgua {
  id: string;
  tipo_agua: TipoAgua;
}

export interface ConfiguracaoConama {
  doce: LimitesParametroAgua;
  salobra: LimitesParametroAgua;
  salina: LimitesParametroAgua;
  classes_adicionais?: ClasseConama[];
}

export type SemaforoConama = 'atende' | 'nao_atende' | 'sem_padrao';

export interface ResultadoParametroConama {
  parametro: 'ph' | 'oxigenio_dissolvido' | 'salinidade' | 'clorofila_a';
  rotulo: string;
  unidade: string;
  valor: number | null;
  criterio_texto: string;
  status: SemaforoConama;
}

export interface EnquadramentoConama {
  tipo_agua: TipoAgua;
  referencia_classe: string;
  geral: SemaforoConama;
  itens: ResultadoParametroConama[];
}
