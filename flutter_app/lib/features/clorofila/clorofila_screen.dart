import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/clorofila.dart';
import '../../core/formatadores.dart';
import '../../core/trofico.dart';
import '../../providers/hidrocampo_providers.dart';

class ClorofilaScreen extends ConsumerStatefulWidget {
  const ClorofilaScreen({super.key});

  @override
  ConsumerState<ClorofilaScreen> createState() => _ClorofilaScreenState();
}

class _ClorofilaScreenState extends ConsumerState<ClorofilaScreen> {
  final _a630 = TextEditingController(text: '0,014');
  final _a645 = TextEditingController(text: '0,010');
  final _a665 = TextEditingController(text: '0,004');
  final _a750 = TextEditingController(text: '0,007');
  final _v1 = TextEditingController(text: '10');
  final _v2 = TextEditingController(text: '0,25');
  final _l = TextEditingController(text: '1');

  @override
  Widget build(BuildContext context) {
    final config = ref.watch(equacaoClorofilaProvider);
    final res = calcularClorofilaA(
      a630: parseNumeroPtBr(_a630.text) ?? 0,
      a645: parseNumeroPtBr(_a645.text) ?? 0,
      a665: parseNumeroPtBr(_a665.text) ?? 0,
      a750: parseNumeroPtBr(_a750.text) ?? 0,
      v1Ml: parseNumeroPtBr(_v1.text) ?? 0,
      v2L: parseNumeroPtBr(_v2.text) ?? 0,
      caminhoOptico: parseNumeroPtBr(_l.text) ?? 0,
      config: config,
    );
    final trofico = classificarEstadoTrofico(res.valido ? res.clorofilaFinalUgL : null);

    return Scaffold(
      appBar: AppBar(title: const Text('Calculadora de Clorofila-a')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Wrap(
            spacing: 8,
            children: [
              ActionChip(
                label: const Text('Exemplo P1 (15/10/2026)'),
                onPressed: () => setState(() {
                  _a630.text = '0,014';
                  _a645.text = '0,010';
                  _a665.text = '0,004';
                  _a750.text = '0,007';
                  _v1.text = '10';
                  _v2.text = '0,25';
                  _l.text = '1';
                }),
              ),
              ActionChip(
                label: const Text('Exemplo P2 (15/10/2026)'),
                onPressed: () => setState(() {
                  _a630.text = '0,011';
                  _a645.text = '0,014';
                  _a665.text = '0,008';
                  _a750.text = '0,010';
                  _v1.text = '10';
                  _v2.text = '0,25';
                  _l.text = '1';
                }),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ...{
            'A630': _a630,
            'A645': _a645,
            'A665': _a665,
            'A750 (turbidez)': _a750,
            'V1 — Volume extrato (mL)': _v1,
            'V2 — Volume filtrado (L)': _v2,
            'L — Caminho óptico (cm)': _l,
          }.entries.map((e) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: TextField(
                  controller: e.value,
                  onChanged: (_) => setState(() {}),
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: InputDecoration(labelText: e.key),
                ),
              )),
          if (res.resultadoNegativo)
            Card(
              color: Theme.of(context).colorScheme.errorContainer,
              child: const Padding(
                padding: EdgeInsets.all(12),
                child: Text(
                  'Atenção: o cálculo bruto ficou negativo (turbidez/A750 elevada frente à A665). O valor reportado foi ajustado para 0,000 µg/L.',
                ),
              ),
            ),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Resultado Final', style: Theme.of(context).textTheme.titleMedium),
                  const SizedBox(height: 4),
                  Text(
                    '${formatarNumeroPtBr(res.clorofilaFinalUgL, casas: 3)} µg/L',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  Text('Estado trófico: ${trofico.rotulo} (${trofico.faixa})'),
                  const Divider(height: 20),
                  Text('Passo a passo:', style: Theme.of(context).textTheme.titleSmall),
                  Text('1. ${formatarNumeroPtBr(config.coef665)} × A665 = ${formatarNumeroPtBr(res.termo665, casas: 5)}'),
                  Text('2. Interferentes (${formatarNumeroPtBr(config.coef645)}·A645 + ${formatarNumeroPtBr(config.coef630)}·A630 + ${formatarNumeroPtBr(config.coef750)}·A750) = ${formatarNumeroPtBr(res.somaInterferentes, casas: 5)}'),
                  Text('3. Diferença líquida = ${formatarNumeroPtBr(res.diferencaAbsorbancia, casas: 5)}'),
                  Text('4. Fator V1 / (V2 · L) = ${formatarNumeroPtBr(res.fatorVolume, casas: 2)}'),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
