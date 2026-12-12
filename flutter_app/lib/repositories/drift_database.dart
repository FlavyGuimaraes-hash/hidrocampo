import 'dart:io';
import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

part 'drift_database.g.dart';

@DataClassName('PontoRow')
class PontosMonitoramento extends Table {
  @override
  String get tableName => 'pontos_monitoramento';

  TextColumn get id => text()();
  TextColumn get codigo => text()();
  TextColumn get nome => text()();
  TextColumn get descricao => text().withDefault(const Constant(''))();
  RealColumn get latitude => real()();
  RealColumn get longitude => real()();
  TextColumn get tipoAgua => text().named('tipo_agua')();
  TextColumn get criadoEm => text().named('criado_em')();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('ColetaRow')
class ColetasCampo extends Table {
  @override
  String get tableName => 'coletas_campo';

  TextColumn get id => text()();
  TextColumn get pontoId => text().named('ponto_id')();
  TextColumn get campanhaNome => text().named('campanha_nome').withDefault(const Constant(''))();
  TextColumn get dataHora => text().named('data_hora')();
  TextColumn get mare => text()();
  TextColumn get periodo => text()();
  TextColumn get status => text()();
  TextColumn get observacoes => text().withDefault(const Constant(''))();
  TextColumn get fotosPaths => text().named('fotos_paths').withDefault(const Constant('[]'))();
  RealColumn get temperaturaC => real().named('temperatura_c').nullable()();
  RealColumn get salinidadePsu => real().named('salinidade_psu').nullable()();
  RealColumn get ph => real().nullable()();
  RealColumn get oxigenioDissolvido => real().named('oxigenio_dissolvido').nullable()();
  RealColumn get saturacaoO2 => real().named('saturacao_o2').nullable()();
  RealColumn get condutividadeUsCm => real().named('condutividade_us_cm').nullable()();
  RealColumn get secchiM => real().named('secchi_m').nullable()();
  RealColumn get a630 => real().nullable()();
  RealColumn get a645 => real().nullable()();
  RealColumn get a665 => real().nullable()();
  RealColumn get a750 => real().nullable()();
  RealColumn get v1Ml => real().named('v1_ml').nullable()();
  RealColumn get v2L => real().named('v2_l').nullable()();
  RealColumn get caminhoOptico => real().named('caminho_optico').nullable()();
  RealColumn get clorofilaA => real().named('clorofila_a').nullable()();
  TextColumn get atualizadoEm => text().named('atualizado_em')();

  @override
  Set<Column> get primaryKey => {id};
}

@DriftDatabase(tables: [PontosMonitoramento, ColetasCampo])
class HidroCampoDatabase extends _$HidroCampoDatabase {
  HidroCampoDatabase() : super(_openConnection());

  @override
  int get schemaVersion => 1;
}

LazyDatabase _openConnection() {
  return LazyDatabase(() async {
    final dir = await getApplicationDocumentsDirectory();
    final file = File(p.join(dir.path, 'hidrocampo.sqlite'));
    return NativeDatabase.createInBackground(file);
  });
}
