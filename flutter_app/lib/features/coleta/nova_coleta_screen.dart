import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import '../../core/formatadores.dart';
import '../../models/coleta_campo.dart';
import '../../providers/hidrocampo_providers.dart';

class NovaColetaScreen extends ConsumerStatefulWidget {
  const NovaColetaScreen({super.key});

  @override
  ConsumerState<NovaColetaScreen> createState() => _NovaColetaScreenState();
}

class _NovaColetaScreenState extends ConsumerState<NovaColetaScreen> {
  String? _pontoId;
  final _campanhaCtrl = TextEditingController(text: 'Campanha ${DateTime.now().day}/${DateTime.now().month}/${DateTime.now().year}');
  final _obsCtrl = TextEditingController();
  final _tempCtrl = TextEditingController();
  final _salCtrl = TextEditingController();
  final _phCtrl = TextEditingController();
  final _odCtrl = TextEditingController();
  final _satCtrl = TextEditingController();
  final _condCtrl = TextEditingController();
  final _secchiCtrl = TextEditingController();

  DateTime _dataHora = DateTime.now();
  MareTipo _mare = MareTipo.vazante;
  PeriodoTipo _periodo = PeriodoTipo.manha;
  final List<String> _fotos = [];

  Future<void> _capturarFoto(ImageSource origem) async {
    final path = await ref.read(fotoServiceProvider).selecionarFoto(origem: origem);
    if (path != null) {
      setState(() => _fotos.add(path));
    }
  }

  Future<void> _salvar(StatusColeta status) async {
    final pontos = ref.read(pontosProvider).valueOrNull ?? [];
    final pontoId = _pontoId ?? (pontos.isNotEmpty ? pontos.first.id : null);
    if (pontoId == null) return;

    final coleta = ColetaCampo(
      id: 'coleta-${DateTime.now().millisecondsSinceEpoch}',
      pontoId: pontoId,
      campanhaNome: _campanhaCtrl.text.trim(),
      dataHora: _dataHora,
      mare: _mare,
      periodo: _periodo,
      status: status,
      observacoes: _obsCtrl.text.trim(),
      fotosPaths: List<String>.from(_fotos),
      temperaturaC: parseNumeroPtBr(_tempCtrl.text),
      salinidadePsu: parseNumeroPtBr(_salCtrl.text),
      ph: parseNumeroPtBr(_phCtrl.text),
      oxigenioDissolvido: parseNumeroPtBr(_odCtrl.text),
      saturacaoO2: parseNumeroPtBr(_satCtrl.text),
      condutividadeUsCm: parseNumeroPtBr(_condCtrl.text),
      secchiM: parseNumeroPtBr(_secchiCtrl.text),
      atualizadoEm: DateTime.now(),
    );

    await ref.read(coletasProvider.notifier).salvar(coleta);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(status == StatusColeta.parcial
              ? 'Coleta parcial salva offline.'
              : 'Coleta finalizada e salva offline.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final pontos = ref.watch(pontosProvider).valueOrNull ?? [];
    final pontoSelecionado = _pontoId ?? (pontos.isNotEmpty ? pontos.first.id : null);

    return Scaffold(
      appBar: AppBar(title: const Text('Nova Coleta')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          DropdownButtonFormField<String>(
            value: pontoSelecionado,
            decoration: const InputDecoration(labelText: 'Ponto de monitoramento'),
            items: pontos
                .map((p) => DropdownMenuItem(value: p.id, child: Text('${p.codigo} — ${p.nome}')))
                .toList(),
            onChanged: (v) => setState(() => _pontoId = v),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _campanhaCtrl,
            decoration: const InputDecoration(labelText: 'Nome da campanha'),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<MareTipo>(
                  value: _mare,
                  decoration: const InputDecoration(labelText: 'Maré'),
                  items: MareTipo.values
                      .map((m) => DropdownMenuItem(value: m, child: Text(m.name)))
                      .toList(),
                  onChanged: (v) => setState(() => _mare = v ?? MareTipo.vazante),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: DropdownButtonFormField<PeriodoTipo>(
                  value: _periodo,
                  decoration: const InputDecoration(labelText: 'Período'),
                  items: PeriodoTipo.values
                      .map((p) => DropdownMenuItem(value: p, child: Text(p.name)))
                      .toList(),
                  onChanged: (v) => setState(() => _periodo = v ?? PeriodoTipo.manha),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text('Parâmetros Físico-Químicos', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          _campoNumerico(_tempCtrl, 'Temperatura da água (°C)'),
          _campoNumerico(_salCtrl, 'Salinidade (‰)'),
          _campoNumerico(_phCtrl, 'pH'),
          _campoNumerico(_odCtrl, 'Oxigênio Dissolvido (mg/L)'),
          _campoNumerico(_satCtrl, 'Saturação de O₂ (%)'),
          _campoNumerico(_condCtrl, 'Condutividade (µS/cm)'),
          _campoNumerico(_secchiCtrl, 'Disco de Secchi (m)'),
          TextField(
            controller: _obsCtrl,
            maxLines: 3,
            decoration: const InputDecoration(labelText: 'Observações de campo'),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _capturarFoto(ImageSource.camera),
                  icon: const Icon(Icons.camera_alt_outlined),
                  label: const Text('Câmera (~1280px)'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _capturarFoto(ImageSource.gallery),
                  icon: const Icon(Icons.photo_library_outlined),
                  label: const Text('Galeria'),
                ),
              ),
            ],
          ),
          if (_fotos.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text('${_fotos.length} foto(s) anexada(s)'),
            ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52)),
                  onPressed: () => _salvar(StatusColeta.parcial),
                  child: const Text('Salvar parcial'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FilledButton(
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
                  onPressed: () => _salvar(StatusColeta.concluida),
                  child: const Text('Finalizar coleta'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _campoNumerico(TextEditingController ctrl, String rotulo) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: TextField(
        controller: ctrl,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        decoration: InputDecoration(labelText: rotulo),
      ),
    );
  }
}
