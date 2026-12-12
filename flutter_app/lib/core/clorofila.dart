class EquacaoClorofilaConfig {
  final double coef665;
  final double coef645;
  final double coef630;
  final double coef750;

  const EquacaoClorofilaConfig({
    this.coef665 = 11.6,
    this.coef645 = 1.31,
    this.coef630 = 0.14,
    this.coef750 = 1.0,
  });

  EquacaoClorofilaConfig copyWith({
    double? coef665,
    double? coef645,
    double? coef630,
    double? coef750,
  }) {
    return EquacaoClorofilaConfig(
      coef665: coef665 ?? this.coef665,
      coef645: coef645 ?? this.coef645,
      coef630: coef630 ?? this.coef630,
      coef750: coef750 ?? this.coef750,
    );
  }
}

class ResultadoClorofila {
  final double termo665;
  final double termo645;
  final double termo630;
  final double termo750;
  final double somaInterferentes;
  final double diferencaAbsorbancia;
  final double fatorVolume;
  final double clorofilaBrutaUgL;
  final double clorofilaFinalUgL;
  final bool resultadoNegativo;
  final bool valido;
  final String? erro;

  const ResultadoClorofila({
    required this.termo665,
    required this.termo645,
    required this.termo630,
    required this.termo750,
    required this.somaInterferentes,
    required this.diferencaAbsorbancia,
    required this.fatorVolume,
    required this.clorofilaBrutaUgL,
    required this.clorofilaFinalUgL,
    required this.resultadoNegativo,
    required this.valido,
    this.erro,
  });
}

/// Cl-a (µg/L) = [11,6·A665 − (1,31·A645 + 0,14·A630 + A750)] × V1 / (V2 · L)
ResultadoClorofila calcularClorofilaA({
  required double a630,
  required double a645,
  required double a665,
  required double a750,
  required double v1Ml,
  required double v2L,
  required double caminhoOptico,
  EquacaoClorofilaConfig config = const EquacaoClorofilaConfig(),
}) {
  if (v2L <= 0 || caminhoOptico <= 0 || v1Ml < 0) {
    return const ResultadoClorofila(
      termo665: 0,
      termo645: 0,
      termo630: 0,
      termo750: 0,
      somaInterferentes: 0,
      diferencaAbsorbancia: 0,
      fatorVolume: 0,
      clorofilaBrutaUgL: 0,
      clorofilaFinalUgL: 0,
      resultadoNegativo: false,
      valido: false,
      erro: 'V2 (L) e caminho óptico L (cm) devem ser maiores que zero.',
    );
  }

  final termo665 = config.coef665 * a665;
  final termo645 = config.coef645 * a645;
  final termo630 = config.coef630 * a630;
  final termo750 = config.coef750 * a750;
  final somaInterferentes = termo645 + termo630 + termo750;
  final diferencaAbsorbancia = termo665 - somaInterferentes;
  final fatorVolume = v1Ml / (v2L * caminhoOptico);
  final clorofilaBruta = diferencaAbsorbancia * fatorVolume;
  final negativo = clorofilaBruta < 0;

  return ResultadoClorofila(
    termo665: termo665,
    termo645: termo645,
    termo630: termo630,
    termo750: termo750,
    somaInterferentes: somaInterferentes,
    diferencaAbsorbancia: diferencaAbsorbancia,
    fatorVolume: fatorVolume,
    clorofilaBrutaUgL: clorofilaBruta,
    clorofilaFinalUgL: negativo ? 0.0 : clorofilaBruta,
    resultadoNegativo: negativo,
    valido: true,
  );
}
