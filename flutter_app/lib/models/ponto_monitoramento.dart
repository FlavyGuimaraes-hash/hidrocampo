import '../core/conama.dart';

class PontoMonitoramento {
  final String id;
  final String codigo;
  final String nome;
  final String descricao;
  final double latitude;
  final double longitude;
  final TipoAgua tipoAgua;
  final DateTime criadoEm;

  const PontoMonitoramento({
    required this.id,
    required this.codigo,
    required this.nome,
    required this.descricao,
    required this.latitude,
    required this.longitude,
    required this.tipoAgua,
    required this.criadoEm,
  });

  Map<String, dynamic> toMap() => {
        'id': id,
        'codigo': codigo,
        'nome': nome,
        'descricao': descricao,
        'latitude': latitude,
        'longitude': longitude,
        'tipo_agua': tipoAgua.name,
        'criado_em': criadoEm.toIso8601String(),
      };

  factory PontoMonitoramento.fromMap(Map<String, dynamic> map) {
    return PontoMonitoramento(
      id: map['id'] as String,
      codigo: map['codigo'] as String,
      nome: map['nome'] as String,
      descricao: (map['descricao'] as String?) ?? '',
      latitude: (map['latitude'] as num).toDouble(),
      longitude: (map['longitude'] as num).toDouble(),
      tipoAgua: TipoAgua.values.firstWhere(
        (e) => e.name == map['tipo_agua'],
        orElse: () => TipoAgua.doce,
      ),
      criadoEm: DateTime.parse(map['criado_em'] as String),
    );
  }
}
