import '../models/coleta_campo.dart';
import '../models/ponto_monitoramento.dart';

/// Interface única de acesso a dados.
/// Permite alternar entre SQLite local (Drift) e backend remoto (Supabase)
/// sem alterar regras de negócio ou telas.
abstract class DataRepository {
  Future<void> inicializarSeedSeVazio();

  Future<List<PontoMonitoramento>> listarPontos();
  Future<void> salvarPonto(PontoMonitoramento ponto);
  Future<void> removerPonto(String id);

  Future<List<ColetaCampo>> listarColetas({String? pontoId});
  Future<void> salvarColeta(ColetaCampo coleta);
  Future<void> removerColeta(String id);

  Future<String> exportarBackupJson();
  Future<void> importarBackupJson(String jsonBruto);
}
