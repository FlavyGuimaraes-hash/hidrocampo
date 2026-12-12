import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import '../../core/conama.dart';
import '../../core/formatadores.dart';
import '../../models/coleta_campo.dart';
import '../../providers/hidrocampo_providers.dart';

class MapaScreen extends ConsumerWidget {
  const MapaScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pontos = ref.watch(pontosProvider).valueOrNull ?? [];
    final coletas = ref.watch(coletasProvider).valueOrNull ?? [];
    final config = ref.watch(configuracaoConamaProvider);

    final centro = pontos.isNotEmpty
        ? LatLng(pontos.first.latitude, pontos.first.longitude)
        : const LatLng(-2.4908, -44.1494);

    return Scaffold(
      appBar: AppBar(title: const Text('Mapa de Pontos')),
      body: FlutterMap(
        options: MapOptions(initialCenter: centro, initialZoom: 13),
        children: [
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            userAgentPackageName: 'br.hidrocampo.app',
          ),
          MarkerLayer(
            markers: pontos.map((p) {
              final ultima = coletas
                  .where((c) => c.pontoId == p.id)
                  .cast<ColetaCampo?>()
                  .firstWhere((_) => true, orElse: () => null);
              final status = ultima == null
                  ? SemaforoConama.semPadrao
                  : avaliarEnquadramentoConama(
                      tipoAgua: p.tipoAgua,
                      ph: ultima.ph,
                      oxigenioDissolvido: ultima.oxigenioDissolvido,
                      salinidadePsu: ultima.salinidadePsu,
                      clorofilaA: ultima.clorofilaA,
                      config: config,
                    ).geral;

              final cor = switch (status) {
                SemaforoConama.atende => Colors.green.shade700,
                SemaforoConama.naoAtende => Colors.red.shade700,
                SemaforoConama.semPadrao => Colors.blueGrey.shade600,
              };

              return Marker(
                point: LatLng(p.latitude, p.longitude),
                width: 140,
                height: 64,
                child: GestureDetector(
                  onTap: () => showDialog(
                    context: context,
                    builder: (_) => AlertDialog(
                      title: Text('${p.codigo} — ${p.nome}'),
                      content: Text(
                        ultima == null
                            ? 'Sem coletas registradas.'
                            : 'Cl-a: ${formatarNumeroPtBr(ultima.clorofilaA, casas: 3)} µg/L\npH: ${formatarNumeroPtBr(ultima.ph, casas: 2)}\nOD: ${formatarNumeroPtBr(ultima.oxigenioDissolvido, casas: 2)} mg/L',
                      ),
                    ),
                  ),
                  child: Column(
                    children: [
                      Icon(Icons.location_on, color: cor, size: 34),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        color: Colors.white.withValues(alpha: 0.9),
                        child: Text(p.codigo, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.black)),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}
