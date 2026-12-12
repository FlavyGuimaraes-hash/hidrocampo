import 'dart:convert';
import 'package:drift/drift.dart';
import '../core/clorofila.dart';
import '../core/conama.dart';
import '../models/coleta_campo.dart';
import '../models/ponto_monitoramento.dart';
import 'data_repository.dart';
import 'drift_database.dart';

class DriftDataRepository implements DataRepository {
  final HidroCampoDatabase db;

  DriftDataRepository(this.db);

  @override
  Future<void> inicializarSeedSeVazio() async {
    final existentes = await db.select(db.pontosMonitoramento).get();
    if (existentes.isNotEmpty) return;

    final p1 = PontoMonitoramento(
      id: 'ponto-p1',
      codigo: 'P1',
      nome: 'Beira-Rio',
      descricao: 'Trecho fluvial de água doce com influência de drenagem urbana.',
      latitude: -2.5003,
      longitude: -44.1650,
      tipoAgua: TipoAgua.doce,
      criadoEm: DateTime(2026, 10, 15, 8, 0),
    );
    final p2 = PontoMonitoramento(
      id: 'ponto-p2',
      codigo: 'P2',
      nome: 'Porto do Mocajituba',
      descricao: 'Área estuarina de água salobra próxima ao atracadouro.',
      latitude: -2.4814,
      longitude: -44.1339,
      tipoAgua: TipoAgua.salobra,
      criadoEm: DateTime(2026, 10, 15, 8, 0),
    );

    await salvarPonto(p1);
    await salvarPonto(p2);

    final clP1 = calcularClorofilaA(
      a630: 0.014,
      a645: 0.010,
      a665: 0.004,
      a750: 0.007,
      v1Ml: 10,
      v2L: 0.25,
      caminhoOptico: 1,
    );
    final clP2 = calcularClorofilaA(
      a630: 0.011,
      a645: 0.014,
      a665: 0.008,
      a750: 0.010,
      v1Ml: 10,
      v2L: 0.25,
      caminhoOptico: 1,
    );

    await salvarColeta(ColetaCampo(
      id: 'coleta-2026-10-15-p1',
      pontoId: p1.id,
      campanhaNome: 'Campanha 15/10/2026',
      dataHora: DateTime(2026, 10, 15, 8, 45),
      mare: MareTipo.vazante,
      periodo: PeriodoTipo.manha,
      status: StatusColeta.concluida,
      observacoes: 'Dados do relatório de 15/10/2026 — P1 Beira-Rio.',
      temperaturaC: 28.4,
      salinidadePsu: 0.2,
      ph: 7.1,
      oxigenioDissolvido: 5.8,
      saturacaoO2: 74.6,
      condutividadeUsCm: 390,
      secchiM: 0.85,
      a630: 0.014,
      a645: 0.010,
      a665: 0.004,
      a750: 0.007,
      v1Ml: 10,
      v2L: 0.25,
      caminhoOptico: 1,
      clorofilaA: double.parse(clP1.clorofilaFinalUgL.toStringAsFixed(3)),
      atualizadoEm: DateTime(2026, 10, 15, 14, 20),
    ));

    await salvarColeta(ColetaCampo(
      id: 'coleta-2026-10-15-p2',
      pontoId: p2.id,
      campanhaNome: 'Campanha 15/10/2026',
      dataHora: DateTime(2026, 10, 15, 10, 15),
      mare: MareTipo.vazante,
      periodo: PeriodoTipo.manha,
      status: StatusColeta.concluida,
      observacoes: 'Dados do relatório de 15/10/2026 — P2 Porto do Mocajituba.',
      temperaturaC: 29.1,
      salinidadePsu: 14.8,
      ph: 7.6,
      oxigenioDissolvido: 6.2,
      saturacaoO2: 86.4,
      condutividadeUsCm: 24300,
      secchiM: 0.65,
      a630: 0.011,
      a645: 0.014,
      a665: 0.008,
      a750: 0.010,
      v1Ml: 10,
      v2L: 0.25,
      caminhoOptico: 1,
      clorofilaA: double.parse(clP2.clorofilaFinalUgL.toStringAsFixed(3)),
      atualizadoEm: DateTime(2026, 10, 15, 14, 40),
    ));
  }

  @override
  Future<List<PontoMonitoramento>> listarPontos() async {
    final rows = await db.select(db.pontosMonitoramento).get();
    return rows
        .map((r) => PontoMonitoramento(
              id: r.id,
              codigo: r.codigo,
              nome: r.nome,
              descricao: r.descricao,
              latitude: r.latitude,
              longitude: r.longitude,
              tipoAgua: TipoAgua.values.firstWhere(
                (e) => e.name == r.tipoAgua,
                orElse: () => TipoAgua.doce,
              ),
              criadoEm: DateTime.parse(r.criadoEm),
            ))
        .toList();
  }

  @override
  Future<void> salvarPonto(PontoMonitoramento ponto) async {
    await db.into(db.pontosMonitoramento).insertOnConflictUpdate(
          PontosMonitoramentoCompanion.insert(
            id: ponto.id,
            codigo: ponto.codigo,
            nome: ponto.nome,
            descricao: Value(ponto.descricao),
            latitude: ponto.latitude,
            longitude: ponto.longitude,
            tipoAgua: ponto.tipoAgua.name,
            criadoEm: ponto.criadoEm.toIso8601String(),
          ),
        );
  }

  @override
  Future<void> removerPonto(String id) async {
    await (db.delete(db.coletasCampo)..where((t) => t.pontoId.equals(id))).go();
    await (db.delete(db.pontosMonitoramento)..where((t) => t.id.equals(id))).go();
  }

  @override
  Future<List<ColetaCampo>> listarColetas({String? pontoId}) async {
    final query = db.select(db.coletasCampo)
      ..orderBy([(t) => OrderingTerm.desc(t.dataHora)]);
    if (pontoId != null) {
      query.where((t) => t.pontoId.equals(pontoId));
    }
    final rows = await query.get();
    return rows
        .map((r) => ColetaCampo(
              id: r.id,
              pontoId: r.pontoId,
              campanhaNome: r.campanhaNome,
              dataHora: DateTime.parse(r.dataHora),
              mare: MareTipo.values.firstWhere((e) => e.name == r.mare),
              periodo: PeriodoTipo.values.firstWhere((e) => e.name == r.periodo),
              status: StatusColeta.values.firstWhere((e) => e.name == r.status),
              observacoes: r.observacoes,
              fotosPaths: List<String>.from(jsonDecode(r.fotosPaths) as List),
              temperaturaC: r.temperaturaC,
              salinidadePsu: r.salinidadePsu,
              ph: r.ph,
              oxigenioDissolvido: r.oxigenioDissolvido,
              saturacaoO2: r.saturacaoO2,
              condutividadeUsCm: r.condutividadeUsCm,
              secchiM: r.secchiM,
              a630: r.a630,
              a645: r.a645,
              a665: r.a665,
              a750: r.a750,
              v1Ml: r.v1Ml,
              v2L: r.v2L,
              caminhoOptico: r.caminhoOptico,
              clorofilaA: r.clorofilaA,
              atualizadoEm: DateTime.parse(r.atualizadoEm),
            ))
        .toList();
  }

  @override
  Future<void> salvarColeta(ColetaCampo c) async {
    await db.into(db.coletasCampo).insertOnConflictUpdate(
          ColetasCampoCompanion.insert(
            id: c.id,
            pontoId: c.pontoId,
            campanhaNome: Value(c.campanhaNome),
            dataHora: c.dataHora.toIso8601String(),
            mare: c.mare.name,
            periodo: c.periodo.name,
            status: c.status.name,
            observacoes: Value(c.observacoes),
            fotosPaths: Value(jsonEncode(c.fotosPaths)),
            temperaturaC: Value(c.temperaturaC),
            salinidadePsu: Value(c.salinidadePsu),
            ph: Value(c.ph),
            oxigenioDissolvido: Value(c.oxigenioDissolvido),
            saturacaoO2: Value(c.saturacaoO2),
            condutividadeUsCm: Value(c.condutividadeUsCm),
            secchiM: Value(c.secchiM),
            a630: Value(c.a630),
            a645: Value(c.a645),
            a665: Value(c.a665),
            a750: Value(c.a750),
            v1Ml: Value(c.v1Ml),
            v2L: Value(c.v2L),
            caminhoOptico: Value(c.caminhoOptico),
            clorofilaA: Value(c.clorofilaA),
            atualizadoEm: c.atualizadoEm.toIso8601String(),
          ),
        );
  }

  @override
  Future<void> removerColeta(String id) async {
    await (db.delete(db.coletasCampo)..where((t) => t.id.equals(id))).go();
  }

  @override
  Future<String> exportarBackupJson() async {
    final pontos = await listarPontos();
    final coletas = await listarColetas();
    return jsonEncode({
      'aplicativo': 'HidroCampo',
      'versao_esquema': 1,
      'exportado_em': DateTime.now().toIso8601String(),
      'pontos': pontos.map((p) => p.toMap()).toList(),
      'coletas': coletas.map((c) => c.toMap()).toList(),
    });
  }

  @override
  Future<void> importarBackupJson(String jsonBruto) async {
    final dados = jsonDecode(jsonBruto) as Map<String, dynamic>;
    final pontos = (dados['pontos'] as List)
        .map((e) => PontoMonitoramento.fromMap(e as Map<String, dynamic>))
        .toList();
    final coletas = (dados['coletas'] as List)
        .map((e) => ColetaCampo.fromMap(e as Map<String, dynamic>))
        .toList();

    for (final p in pontos) {
      await salvarPonto(p);
    }
    for (final c in coletas) {
      await salvarColeta(c);
    }
  }
}
