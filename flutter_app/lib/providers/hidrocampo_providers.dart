import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/clorofila.dart';
import '../core/conama.dart';
import '../models/coleta_campo.dart';
import '../models/ponto_monitoramento.dart';
import '../repositories/data_repository.dart';
import '../repositories/drift_data_repository.dart';
import '../repositories/drift_database.dart';
import '../services/export_service.dart';
import '../services/foto_service.dart';
import '../services/localizacao_service.dart';

final databaseProvider = Provider<HidroCampoDatabase>((ref) {
  final db = HidroCampoDatabase();
  ref.onDispose(db.close);
  return db;
});

/// Para alternar para Supabase depois, basta retornar SupabaseDataRepository(Supabase.instance.client).
final dataRepositoryProvider = Provider<DataRepository>((ref) {
  return DriftDataRepository(ref.watch(databaseProvider));
});

final localizacaoServiceProvider = Provider((_) => LocalizacaoService());
final fotoServiceProvider = Provider((_) => FotoService());
final exportServiceProvider = Provider((_) => ExportService());

final themeModeProvider = StateProvider<ThemeMode>((_) => ThemeMode.system);

final equacaoClorofilaProvider = StateProvider<EquacaoClorofilaConfig>(
  (_) => const EquacaoClorofilaConfig(),
);

final configuracaoConamaProvider = StateProvider<Map<TipoAgua, LimitesConama>>(
  (_) => Map<TipoAgua, LimitesConama>.from(configuracaoConamaPadrao),
);

final pontosProvider =
    AsyncNotifierProvider<PontosNotifier, List<PontoMonitoramento>>(
  PontosNotifier.new,
);

class PontosNotifier extends AsyncNotifier<List<PontoMonitoramento>> {
  @override
  Future<List<PontoMonitoramento>> build() async {
    final repo = ref.watch(dataRepositoryProvider);
    await repo.inicializarSeedSeVazio();
    return repo.listarPontos();
  }

  Future<void> salvar(PontoMonitoramento ponto) async {
    final repo = ref.read(dataRepositoryProvider);
    await repo.salvarPonto(ponto);
    ref.invalidateSelf();
  }

  Future<void> remover(String id) async {
    final repo = ref.read(dataRepositoryProvider);
    await repo.removerPonto(id);
    ref.invalidateSelf();
    ref.invalidate(coletasProvider);
  }
}

final coletasProvider =
    AsyncNotifierProvider<ColetasNotifier, List<ColetaCampo>>(
  ColetasNotifier.new,
);

class ColetasNotifier extends AsyncNotifier<List<ColetaCampo>> {
  @override
  Future<List<ColetaCampo>> build() async {
    final repo = ref.watch(dataRepositoryProvider);
    await repo.inicializarSeedSeVazio();
    return repo.listarColetas();
  }

  Future<void> salvar(ColetaCampo coleta) async {
    final repo = ref.read(dataRepositoryProvider);
    await repo.salvarColeta(coleta);
    ref.invalidateSelf();
  }

  Future<void> remover(String id) async {
    final repo = ref.read(dataRepositoryProvider);
    await repo.removerColeta(id);
    ref.invalidateSelf();
  }
}
