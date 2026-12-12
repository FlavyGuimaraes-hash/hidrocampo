import 'dart:convert';

enum MareTipo { enchente, vazante, preamar, baixaMar }

enum PeriodoTipo { manha, tarde, noite }

enum StatusColeta { parcial, concluida }

class ColetaCampo {
  final String id;
  final String pontoId;
  final String campanhaNome;
  final DateTime dataHora;
  final MareTipo mare;
  final PeriodoTipo periodo;
  final StatusColeta status;
  final String observacoes;
  final List<String> fotosPaths;
  final double? temperaturaC;
  final double? salinidadePsu;
  final double? ph;
  final double? oxigenioDissolvido;
  final double? saturacaoO2;
  final double? condutividadeUsCm;
  final double? secchiM;
  final double? a630;
  final double? a645;
  final double? a665;
  final double? a750;
  final double? v1Ml;
  final double? v2L;
  final double? caminhoOptico;
  final double? clorofilaA;
  final DateTime atualizadoEm;

  const ColetaCampo({
    required this.id,
    required this.pontoId,
    required this.campanhaNome,
    required this.dataHora,
    required this.mare,
    required this.periodo,
    required this.status,
    this.observacoes = '',
    this.fotosPaths = const [],
    this.temperaturaC,
    this.salinidadePsu,
    this.ph,
    this.oxigenioDissolvido,
    this.saturacaoO2,
    this.condutividadeUsCm,
    this.secchiM,
    this.a630,
    this.a645,
    this.a665,
    this.a750,
    this.v1Ml,
    this.v2L,
    this.caminhoOptico,
    this.clorofilaA,
    required this.atualizadoEm,
  });

  Map<String, dynamic> toMap() => {
        'id': id,
        'ponto_id': pontoId,
        'campanha_nome': campanhaNome,
        'data_hora': dataHora.toIso8601String(),
        'mare': mare.name,
        'periodo': periodo.name,
        'status': status.name,
        'observacoes': observacoes,
        'fotos_paths': jsonEncode(fotosPaths),
        'temperatura_c': temperaturaC,
        'salinidade_psu': salinidadePsu,
        'ph': ph,
        'oxigenio_dissolvido': oxigenioDissolvido,
        'saturacao_o2': saturacaoO2,
        'condutividade_us_cm': condutividadeUsCm,
        'secchi_m': secchiM,
        'a630': a630,
        'a645': a645,
        'a665': a665,
        'a750': a750,
        'v1_ml': v1Ml,
        'v2_l': v2L,
        'caminho_optico': caminhoOptico,
        'clorofila_a': clorofilaA,
        'atualizado_em': atualizadoEm.toIso8601String(),
      };

  factory ColetaCampo.fromMap(Map<String, dynamic> map) {
    final fotosRaw = map['fotos_paths'];
    final fotos = fotosRaw is String
        ? List<String>.from(jsonDecode(fotosRaw) as List)
        : (fotosRaw is List ? List<String>.from(fotosRaw) : <String>[]);

    return ColetaCampo(
      id: map['id'] as String,
      pontoId: map['ponto_id'] as String,
      campanhaNome: (map['campanha_nome'] as String?) ?? '',
      dataHora: DateTime.parse(map['data_hora'] as String),
      mare: MareTipo.values.firstWhere(
        (e) => e.name == map['mare'],
        orElse: () => MareTipo.vazante,
      ),
      periodo: PeriodoTipo.values.firstWhere(
        (e) => e.name == map['periodo'],
        orElse: () => PeriodoTipo.manha,
      ),
      status: StatusColeta.values.firstWhere(
        (e) => e.name == map['status'],
        orElse: () => StatusColeta.parcial,
      ),
      observacoes: (map['observacoes'] as String?) ?? '',
      fotosPaths: fotos,
      temperaturaC: (map['temperatura_c'] as num?)?.toDouble(),
      salinidadePsu: (map['salinidade_psu'] as num?)?.toDouble(),
      ph: (map['ph'] as num?)?.toDouble(),
      oxigenioDissolvido: (map['oxigenio_dissolvido'] as num?)?.toDouble(),
      saturacaoO2: (map['saturacao_o2'] as num?)?.toDouble(),
      condutividadeUsCm: (map['condutividade_us_cm'] as num?)?.toDouble(),
      secchiM: (map['secchi_m'] as num?)?.toDouble(),
      a630: (map['a630'] as num?)?.toDouble(),
      a645: (map['a645'] as num?)?.toDouble(),
      a665: (map['a665'] as num?)?.toDouble(),
      a750: (map['a750'] as num?)?.toDouble(),
      v1Ml: (map['v1_ml'] as num?)?.toDouble(),
      v2L: (map['v2_l'] as num?)?.toDouble(),
      caminhoOptico: (map['caminho_optico'] as num?)?.toDouble(),
      clorofilaA: (map['clorofila_a'] as num?)?.toDouble(),
      atualizadoEm: DateTime.parse(map['atualizado_em'] as String),
    );
  }
}
