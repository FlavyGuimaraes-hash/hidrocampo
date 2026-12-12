import { ColetaCampo, PontoMonitoramento } from '../types/hidrocampo';
import { calcularClorofilaA } from '../core/clorofila';

export const PONTOS_SEED: PontoMonitoramento[] = [
  {
    id: 'ponto-p1',
    codigo: 'P1',
    nome: 'Beira-Rio',
    descricao: 'Trecho fluvial de água doce com influência de drenagem urbana marginal.',
    latitude: -2.5003,
    longitude: -44.165,
    tipo_agua: 'doce',
    criado_em: '2026-10-15T08:00:00-03:00',
  },
  {
    id: 'ponto-p2',
    codigo: 'P2',
    nome: 'Porto do Mocajituba',
    descricao: 'Área estuarina de água salobra próxima ao atracadouro e manguezal.',
    latitude: -2.4814,
    longitude: -44.1339,
    tipo_agua: 'salobra',
    criado_em: '2026-10-15T08:00:00-03:00',
  },
];

const clP1 = calcularClorofilaA({
  a630: 0.014,
  a645: 0.01,
  a665: 0.004,
  a750: 0.007,
  v1_ml: 10,
  v2_l: 0.25,
  caminho_optico: 1,
});

const clP2 = calcularClorofilaA({
  a630: 0.011,
  a645: 0.014,
  a665: 0.008,
  a750: 0.01,
  v1_ml: 10,
  v2_l: 0.25,
  caminho_optico: 1,
});

export const COLETAS_SEED: ColetaCampo[] = [
  {
    id: 'coleta-2026-10-15-p1',
    ponto_id: 'ponto-p1',
    campanha_nome: 'Campanha 15/10/2026',
    data_hora: '2026-10-15T08:45:00-03:00',
    mare: 'vazante',
    periodo: 'manha',
    status: 'concluida',
    observacoes:
      'Coleta inicial do relatório de 15/10/2026 em P1 Beira-Rio. Leituras espectrofotométricas consolidadas em laboratório.',
    fotos_base64: [],
    temperatura_c: 28.4,
    salinidade_psu: 0.2,
    ph: 7.1,
    oxigenio_dissolvido: 5.8,
    saturacao_o2: 74.6,
    condutividade_us_cm: 390,
    secchi_m: 0.85,
    a630: 0.014,
    a645: 0.01,
    a665: 0.004,
    a750: 0.007,
    v1_ml: 10,
    v2_l: 0.25,
    caminho_optico: 1,
    clorofila_a: Number(clP1.clorofila_final_ug_l.toFixed(3)),
    atualizado_em: '2026-10-15T14:20:00-03:00',
  },
  {
    id: 'coleta-2026-10-15-p2',
    ponto_id: 'ponto-p2',
    campanha_nome: 'Campanha 15/10/2026',
    data_hora: '2026-10-15T10:15:00-03:00',
    mare: 'vazante',
    periodo: 'manha',
    status: 'concluida',
    observacoes:
      'Coleta inicial do relatório de 15/10/2026 em P2 Porto do Mocajituba. Água salobra estuarina com maré vazante.',
    fotos_base64: [],
    temperatura_c: 29.1,
    salinidade_psu: 14.8,
    ph: 7.6,
    oxigenio_dissolvido: 6.2,
    saturacao_o2: 86.4,
    condutividade_us_cm: 24300,
    secchi_m: 0.65,
    a630: 0.011,
    a645: 0.014,
    a665: 0.008,
    a750: 0.01,
    v1_ml: 10,
    v2_l: 0.25,
    caminho_optico: 1,
    clorofila_a: Number(clP2.clorofila_final_ug_l.toFixed(3)),
    atualizado_em: '2026-10-15T14:40:00-03:00',
  },
];
