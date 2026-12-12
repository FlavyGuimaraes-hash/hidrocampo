import { EquacaoClorofilaConfig } from '../types/hidrocampo';

export const EQUACAO_CLOROFILA_PADRAO: EquacaoClorofilaConfig = {
  coef_665: 11.6,
  coef_645: 1.31,
  coef_630: 0.14,
  coef_750: 1.0,
};

export interface EntradaClorofila {
  a630: number;
  a645: number;
  a665: number;
  a750: number;
  v1_ml: number;
  v2_l: number;
  caminho_optico: number;
}

export interface ResultadoClorofila {
  termo_665: number;
  termo_645: number;
  termo_630: number;
  termo_750: number;
  soma_interferentes: number;
  diferenca_absorbancia: number;
  fator_volume: number;
  clorofila_bruta_ug_l: number;
  clorofila_final_ug_l: number;
  resultado_negativo: boolean;
  valido: boolean;
  erro?: string;
}

/**
 * Fórmula tricromática configurável:
 * Cl-a (µg/L) = [coef_665·A665 − (coef_645·A645 + coef_630·A630 + coef_750·A750)] × V1 / (V2 · L)
 */
export function calcularClorofilaA(
  entrada: EntradaClorofila,
  config: EquacaoClorofilaConfig = EQUACAO_CLOROFILA_PADRAO,
): ResultadoClorofila {
  if (entrada.v2_l <= 0 || entrada.caminho_optico <= 0 || entrada.v1_ml < 0) {
    return {
      termo_665: 0,
      termo_645: 0,
      termo_630: 0,
      termo_750: 0,
      soma_interferentes: 0,
      diferenca_absorbancia: 0,
      fator_volume: 0,
      clorofila_bruta_ug_l: 0,
      clorofila_final_ug_l: 0,
      resultado_negativo: false,
      valido: false,
      erro: 'V2 (L) e caminho óptico L (cm) devem ser maiores que zero.',
    };
  }

  const termo_665 = config.coef_665 * entrada.a665;
  const termo_645 = config.coef_645 * entrada.a645;
  const termo_630 = config.coef_630 * entrada.a630;
  const termo_750 = config.coef_750 * entrada.a750;
  const soma_interferentes = termo_645 + termo_630 + termo_750;
  const diferenca_absorbancia = termo_665 - soma_interferentes;
  const fator_volume = entrada.v1_ml / (entrada.v2_l * entrada.caminho_optico);
  const clorofila_bruta_ug_l = diferenca_absorbancia * fator_volume;
  const resultado_negativo = clorofila_bruta_ug_l < 0;

  return {
    termo_665,
    termo_645,
    termo_630,
    termo_750,
    soma_interferentes,
    diferenca_absorbancia,
    fator_volume,
    clorofila_bruta_ug_l,
    clorofila_final_ug_l: resultado_negativo ? 0 : clorofila_bruta_ug_l,
    resultado_negativo,
    valido: true,
  };
}
