import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/conama.dart';
import '../../core/formatadores.dart';
import '../../core/trofico.dart';
import '../../models/coleta_campo.dart';
import '../../models/ponto_monitoramento.dart';
import '../../providers/hidrocampo_providers.dart';

class InicioScreen extends ConsumerWidget {
  const InicioScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pontosAsync = ref.watch(pontosProvider);
    final coletasAsync = ref.watch(coletasProvider);
    final conamaConfig = ref.watch(configuracaoConamaProvider);
    final themeMode = ref.watch(themeModeProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('HidroCampo'),
        actions: [
          IconButton(
            tooltip: 'Alternar tema claro/escuro',
            icon: Icon(
              themeMode == ThemeMode.dark ? Icons.light_mode : Icons.dark_mode,
            ),
            onPressed: () {
              ref.read(themeModeProvider.notifier).state =
                  themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(pontosProvider);
          ref.invalidate(coletasProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Caderno de Campo Digital',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      avisoResolucaoVigente,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 12),
                    FilledButton.icon(
                      onPressed: () => context.go('/nova-coleta'),
                      icon: const Icon(Icons.add_circle_outline),
                      label: const Text('Registrar Nova Coleta'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Pontos de Monitoramento',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                TextButton.icon(
                  onPressed: () => _abrirModalNovoPonto(context, ref),
                  icon: const Icon(Icons.add_location_alt_outlined),
                  label: const Text('Novo ponto'),
                ),
              ],
            ),
            const SizedBox(height: 8),
            pontosAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => Text('Erro ao carregar pontos: $err'),
              data: (pontos) {
                final coletas = coletasAsync.valueOrNull ?? <ColetaCampo>[];
                return Column(
                  children: pontos.map((ponto) {
                    final ultima = coletas
                        .where((c) => c.pontoId == ponto.id)
                        .cast<ColetaCampo?>()
                        .firstWhere((_) => true, orElse: () => null);
                    final enq = ultima == null
                        ? null
                        : avaliarEnquadramentoConama(
                            tipoAgua: ponto.tipoAgua,
                            ph: ultima.ph,
                            oxigenioDissolvido: ultima.oxigenioDissolvido,
                            salinidadePsu: ultima.salinidadePsu,
                            clorofilaA: ultima.clorofilaA,
                            config: conamaConfig,
                          );
                    final trofico = classificarEstadoTrofico(ultima?.clorofilaA);

                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      child: ListTile(
                        contentPadding: const EdgeInsets.all(14),
                        title: Text('${ponto.codigo} — ${ponto.nome}'),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 4),
                            Text(
                              '${ponto.tipoAgua.name.toUpperCase()} · ${formatarNumeroPtBr(ponto.latitude, casas: 4)}, ${formatarNumeroPtBr(ponto.longitude, casas: 4)}',
                            ),
                            if (ultima != null) ...[
                              const SizedBox(height: 6),
                              Text(
                                'Última: ${formatarDataHoraPtBr(ultima.dataHora)} · Cl-a ${formatarNumeroPtBr(ultima.clorofilaA, casas: 3)} µg/L (${trofico.rotulo}) · CONAMA: ${enq?.geral.name ?? ""}',
                              ),
                            ],
                          ],
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.go('/historico'),
                      ),
                    );
                  }).toList(),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _abrirModalNovoPonto(BuildContext context, WidgetRef ref) async {
    final codigoCtrl = TextEditingController();
    final nomeCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final latCtrl = TextEditingController();
    final lonCtrl = TextEditingController();
    TipoAgua tipoSelecionado = TipoAgua.doce;

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            16,
            16,
            MediaQuery.of(ctx).viewInsets.bottom + 16,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Cadastrar Ponto', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 12),
                TextField(
                  controller: codigoCtrl,
                  decoration: const InputDecoration(labelText: 'Código (ex.: P3)'),
                ),
                TextField(
                  controller: nomeCtrl,
                  decoration: const InputDecoration(labelText: 'Nome do ponto'),
                ),
                TextField(
                  controller: descCtrl,
                  decoration: const InputDecoration(labelText: 'Descrição'),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: latCtrl,
                        keyboardType: const TextInputType.numberWithOptions(signed: true, decimal: true),
                        decoration: const InputDecoration(labelText: 'Latitude'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: lonCtrl,
                        keyboardType: const TextInputType.numberWithOptions(signed: true, decimal: true),
                        decoration: const InputDecoration(labelText: 'Longitude'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  onPressed: () async {
                    try {
                      final pos = await ref.read(localizacaoServiceProvider).obterPosicaoAtual();
                      latCtrl.text = pos.latitude.toStringAsFixed(4);
                      lonCtrl.text = pos.longitude.toStringAsFixed(4);
                    } catch (e) {
                      if (ctx.mounted) {
                        ScaffoldMessenger.of(ctx).showSnackBar(
                          SnackBar(content: Text(e.toString())),
                        );
                      }
                    }
                  },
                  icon: const Icon(Icons.my_location),
                  label: const Text('Usar GPS atual'),
                ),
                DropdownButtonFormField<TipoAgua>(
                  value: tipoSelecionado,
                  decoration: const InputDecoration(labelText: 'Tipo de água'),
                  items: TipoAgua.values
                      .map((t) => DropdownMenuItem(value: t, child: Text(t.name)))
                      .toList(),
                  onChanged: (v) => setState(() => tipoSelecionado = v ?? TipoAgua.doce),
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: () async {
                    final lat = parseNumeroPtBr(latCtrl.text);
                    final lon = parseNumeroPtBr(lonCtrl.text);
                    if (nomeCtrl.text.trim().isEmpty || lat == null || lon == null) return;
                    final novo = PontoMonitoramento(
                      id: 'ponto-${DateTime.now().millisecondsSinceEpoch}',
                      codigo: codigoCtrl.text.trim().isEmpty ? 'P' : codigoCtrl.text.trim(),
                      nome: nomeCtrl.text.trim(),
                      descricao: descCtrl.text.trim(),
                      latitude: lat,
                      longitude: lon,
                      tipoAgua: tipoSelecionado,
                      criadoEm: DateTime.now(),
                    );
                    await ref.read(pontosProvider.notifier).salvar(novo);
                    if (ctx.mounted) Navigator.pop(ctx);
                  },
                  child: const Text('Salvar Ponto'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
