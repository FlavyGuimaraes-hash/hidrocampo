import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/formatadores.dart';
import '../../providers/hidrocampo_providers.dart';

class HistoricoScreen extends ConsumerWidget {
  const HistoricoScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pontos = ref.watch(pontosProvider).valueOrNull ?? [];
    final coletas = ref.watch(coletasProvider).valueOrNull ?? [];
    final config = ref.watch(configuracaoConamaProvider);
    final mapaPontos = {for (final p in pontos) p.id: p};

    return Scaffold(
      appBar: AppBar(
        title: const Text('Histórico e Exportação'),
        actions: [
          IconButton(
            tooltip: 'Exportar PDF da campanha',
            icon: const Icon(Icons.picture_as_pdf_outlined),
            onPressed: () async {
              final bytes = await ref.read(exportServiceProvider).gerarPdfCampanha(
                    campanha: 'Campanha 15/10/2026',
                    coletas: coletas,
                    pontos: pontos,
                    configConama: config,
                  );
              await ref
                  .read(exportServiceProvider)
                  .imprimirOuCompartilharPdf(bytes, 'hidrocampo_campanha.pdf');
            },
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Clorofila-a por Coleta (µg/L)', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 12),
          SizedBox(
            height: 220,
            child: BarChart(
              BarChartData(
                extraLinesData: ExtraLinesData(
                  horizontalLines: [
                    HorizontalLine(
                      y: 30,
                      color: Colors.red.shade600,
                      dashArray: [6, 4],
                      label: HorizontalLineLabel(
                        show: true,
                        labelResolver: (_) => 'CONAMA Doce Cl.2 (30 µg/L)',
                      ),
                    ),
                  ],
                ),
                barGroups: coletas.asMap().entries.map((entry) {
                  return BarChartGroupData(
                    x: entry.key,
                    barRods: [
                      BarChartRodData(
                        toY: entry.value.clorofilaA ?? 0,
                        color: Theme.of(context).colorScheme.primary,
                        width: 22,
                      ),
                    ],
                  );
                }).toList(),
              ),
            ),
          ),
          const SizedBox(height: 20),
          Text('Registros', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          ...coletas.map((c) {
            final ponto = mapaPontos[c.pontoId];
            return Card(
              child: ListTile(
                title: Text('${ponto?.codigo ?? ""} — ${ponto?.nome ?? "Ponto"}'),
                subtitle: Text(
                  '${formatarDataHoraPtBr(c.dataHora)} · Cl-a ${formatarNumeroPtBr(c.clorofilaA, casas: 3)} µg/L · pH ${formatarNumeroPtBr(c.ph, casas: 2)} · OD ${formatarNumeroPtBr(c.oxigenioDissolvido, casas: 2)} mg/L',
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}
