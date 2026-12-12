enum TipoAgua { doce, salobra, salina }

enum SemaforoConama { atende, naoAtende, semPadrao }

class LimitesConama {
  final double? phMin;
  final double? phMax;
  final double? odMin;
  final double? salinidadeMin;
  final double? salinidadeMax;
  final double? clorofilaMax;
  final String referenciaClasse;

  const LimitesConama({
    this.phMin,
    this.phMax,
    this.odMin,
    this.salinidadeMin,
    this.salinidadeMax,
    this.clorofilaMax,
    required this.referenciaClasse,
  });

  LimitesConama copyWith({
    double? phMin,
    double? phMax,
    double? odMin,
    double? salinidadeMin,
    double? salinidadeMax,
    double? clorofilaMax,
    String? referenciaClasse,
  }) {
    return LimitesConama(
      phMin: phMin ?? this.phMin,
      phMax: phMax ?? this.phMax,
      odMin: odMin ?? this.odMin,
      salinidadeMin: salinidadeMin ?? this.salinidadeMin,
      salinidadeMax: salinidadeMax ?? this.salinidadeMax,
      clorofilaMax: clorofilaMax ?? this.clorofilaMax,
      referenciaClasse: referenciaClasse ?? this.referenciaClasse,
    );
  }
}

class ResultadoParametroConama {
  final String parametro;
  final String rotulo;
  final String unidade;
  final double? valor;
  final String criterioTexto;
  final SemaforoConama status;

  const ResultadoParametroConama({
    required this.parametro,
    required this.rotulo,
    required this.unidade,
    required this.valor,
    required this.criterioTexto,
    required this.status,
  });
}

class EnquadramentoConama {
  final TipoAgua tipoAgua;
  final String referenciaClasse;
  final SemaforoConama geral;
  final List<ResultadoParametroConama> itens;

  const EnquadramentoConama({
    required this.tipoAgua,
    required this.referenciaClasse,
    required this.geral,
    required this.itens,
  });
}

const String avisoResolucaoVigente =
    'Enquadramento indicativo baseado na Resolução CONAMA nº 357/2005. Confirme a classe específica do corpo hídrico e eventuais atualizações na resolução vigente.';

const Map<TipoAgua, LimitesConama> configuracaoConamaPadrao = {
  TipoAgua.doce: LimitesConama(
    phMin: 6.0,
    phMax: 9.0,
    odMin: 5.0,
    salinidadeMax: 0.5,
    clorofilaMax: 30.0,
    referenciaClasse: 'Água Doce — Classe 2 (CONAMA 357/2005, Art. 15)',
  ),
  TipoAgua.salobra: LimitesConama(
    phMin: 6.5,
    phMax: 8.5,
    odMin: 5.0,
    salinidadeMin: 0.5,
    salinidadeMax: 30.0,
    referenciaClasse: 'Água Salobra — Classe 1 (CONAMA 357/2005, Art. 21)',
  ),
  TipoAgua.salina: LimitesConama(
    phMin: 6.5,
    phMax: 8.5,
    odMin: 6.0,
    salinidadeMin: 30.0,
    referenciaClasse: 'Água Salina — Classe 1 (CONAMA 357/2005, Art. 18)',
  ),
};

SemaforoConama _avaliarFaixa(
  double? valor,
  double? min,
  double? max, {
  bool inclusivoMin = true,
  bool inclusivoMax = true,
}) {
  if (min == null && max == null) return SemaforoConama.semPadrao;
  if (valor == null || valor.isNaN) return SemaforoConama.semPadrao;
  if (min != null) {
    if (inclusivoMin ? valor < min : valor <= min) {
      return SemaforoConama.naoAtende;
    }
  }
  if (max != null) {
    if (inclusivoMax ? valor > max : valor >= max) {
      return SemaforoConama.naoAtende;
    }
  }
  return SemaforoConama.atende;
}

String _fmt(double v) => v.toStringAsFixed(1).replaceAll('.', ',');

String _textoCriterio(double? min, double? max, String unidade) {
  final suf = unidade.isEmpty ? '' : ' $unidade';
  if (min == null && max == null) return 'Sem padrão numérico fixo';
  if (min != null && max != null) return '${_fmt(min)} a ${_fmt(max)}$suf';
  if (min != null) return '≥ ${_fmt(min)}$suf';
  return '≤ ${_fmt(max!)}$suf';
}

EnquadramentoConama avaliarEnquadramentoConama({
  required TipoAgua tipoAgua,
  double? ph,
  double? oxigenioDissolvido,
  double? salinidadePsu,
  double? clorofilaA,
  Map<TipoAgua, LimitesConama> config = configuracaoConamaPadrao,
}) {
  final limites = config[tipoAgua]!;

  final itens = <ResultadoParametroConama>[
    ResultadoParametroConama(
      parametro: 'ph',
      rotulo: 'pH',
      unidade: '',
      valor: ph,
      criterioTexto: _textoCriterio(limites.phMin, limites.phMax, ''),
      status: _avaliarFaixa(ph, limites.phMin, limites.phMax),
    ),
    ResultadoParametroConama(
      parametro: 'oxigenio_dissolvido',
      rotulo: 'Oxigênio Dissolvido (OD)',
      unidade: 'mg/L',
      valor: oxigenioDissolvido,
      criterioTexto: _textoCriterio(limites.odMin, null, 'mg/L'),
      status: _avaliarFaixa(oxigenioDissolvido, limites.odMin, null),
    ),
    ResultadoParametroConama(
      parametro: 'salinidade',
      rotulo: 'Salinidade',
      unidade: '‰',
      valor: salinidadePsu,
      criterioTexto: tipoAgua == TipoAgua.salobra
          ? '> 0,5 a < 30,0 ‰'
          : _textoCriterio(limites.salinidadeMin, limites.salinidadeMax, '‰'),
      status: tipoAgua == TipoAgua.salobra
          ? _avaliarFaixa(
              salinidadePsu,
              limites.salinidadeMin,
              limites.salinidadeMax,
              inclusivoMin: false,
              inclusivoMax: false,
            )
          : _avaliarFaixa(
              salinidadePsu,
              limites.salinidadeMin,
              limites.salinidadeMax,
            ),
    ),
    ResultadoParametroConama(
      parametro: 'clorofila_a',
      rotulo: 'Clorofila-a',
      unidade: 'µg/L',
      valor: clorofilaA,
      criterioTexto: _textoCriterio(null, limites.clorofilaMax, 'µg/L'),
      status: _avaliarFaixa(clorofilaA, null, limites.clorofilaMax),
    ),
  ];

  final algumNaoAtende = itens.any((i) => i.status == SemaforoConama.naoAtende);
  final algumAtende = itens.any((i) => i.status == SemaforoConama.atende);

  final geral = algumNaoAtende
      ? SemaforoConama.naoAtende
      : (algumAtende ? SemaforoConama.atende : SemaforoConama.semPadrao);

  return EnquadramentoConama(
    tipoAgua: tipoAgua,
    referenciaClasse: limites.referenciaClasse,
    geral: geral,
    itens: itens,
  );
}
