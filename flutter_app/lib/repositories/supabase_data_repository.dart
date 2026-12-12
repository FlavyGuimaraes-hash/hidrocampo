import 'dart:convert';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/coleta_campo.dart';
import '../models/ponto_monitoramento.dart';
import 'data_repository.dart';

/// Implementação preparada para sincronização com Supabase Postgres + Supabase Auth.
/// Utiliza exatamente os mesmos campos snake_case das tabelas locais do Drift.
class SupabaseDataRepository implements DataRepository {
  final SupabaseClient client;

  SupabaseDataRepository(this.client);

  @override
  Future<void> inicializarSeedSeVazio() async {
    // Em produção com Supabase, os pontos iniciais podem ser provisionados via SQL migration.
  }

  @override
  Future<List<PontoMonitoramento>> listarPontos() async {
    final data = await client
        .from('pontos_monitoramento')
        .select()
        .order('codigo', ascending: true);
    return (data as List)
        .map((e) => PontoMonitoramento.fromMap(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<void> salvarPonto(PontoMonitoramento ponto) async {
    await client.from('pontos_monitoramento').upsert(ponto.toMap());
  }

  @override
  Future<void> removerPonto(String id) async {
    await client.from('pontos_monitoramento').delete().eq('id', id);
  }

  @override
  Future<List<ColetaCampo>> listarColetas({String? pontoId}) async {
    var query = client.from('coletas_campo').select();
    if (pontoId != null) {
      query = query.eq('ponto_id', pontoId);
    }
    final data = await query.order('data_hora', ascending: false);
    return (data as List)
        .map((e) => ColetaCampo.fromMap(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<void> salvarColeta(ColetaCampo coleta) async {
    await client.from('coletas_campo').upsert(coleta.toMap());
  }

  @override
  Future<void> removerColeta(String id) async {
    await client.from('coletas_campo').delete().eq('id', id);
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
    for (final p in (dados['pontos'] as List)) {
      await salvarPonto(PontoMonitoramento.fromMap(p as Map<String, dynamic>));
    }
    for (final c in (dados['coletas'] as List)) {
      await salvarColeta(ColetaCampo.fromMap(c as Map<String, dynamic>));
    }
  }
}
