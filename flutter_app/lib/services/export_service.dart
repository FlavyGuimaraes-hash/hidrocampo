import 'dart:typed_data';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../core/conama.dart';
import '../core/formatadores.dart';
import '../core/trofico.dart';
import '../models/coleta_campo.dart';
import '../models/ponto_monitoramento.dart';

class ExportService {
  String gerarCsv({
    required List<ColetaCampo> coletas,
    required List<PontoMonitoramento> pontos,
    required Map<TipoAgua, LimitesConama> configConama,
  }) {
    final mapaPontos = {for (final p in pontos) p.id: p};
    const cabecalho =
        'id;ponto_codigo;ponto_nome;campanha_nome;data_hora;mare;periodo;status;temperatura_c;salinidade_psu;ph;oxigenio_dissolvido;saturacao_o2;condutividade_us_cm;secchi_m;a630;a645;a665;a750;v1_ml;v2_l;caminho_optico;clorofila_a;estado_trofico;enquadramento_conama';
    final linhas = coletas.map((c) {
      final ponto = mapaPontos[c.pontoId];
      final tipo = ponto?.tipoAgua ?? TipoAgua.doce;
      final enq = avaliarEnquadramentoConama(
        tipoAgua: tipo,
        ph: c.ph,
        oxigenioDissolvido: c.oxigenioDissolvido,
        salinidadePsu: c.salinidadePsu,
        clorofilaA: c.clorofilaA,
        config: configConama,
      );
      final trofico = classificarEstadoTrofico(c.clorofilaA);

      return [
        c.id,
        ponto?.codigo ?? '',
        ponto?.nome ?? '',
        c.campanhaNome,
        c.dataHora.toIso8601String(),
        c.mare.name,
        c.periodo.name,
        c.status.name,
        formatarNumeroPtBr(c.temperaturaC, casas: 1),
        formatarNumeroPtBr(c.salinidadePsu, casas: 2),
        formatarNumeroPtBr(c.ph, casas: 2),
        formatarNumeroPtBr(c.oxigenioDissolvido, casas: 2),
        formatarNumeroPtBr(c.saturacaoO2, casas: 1),
        formatarNumeroPtBr(c.condutividadeUsCm, casas: 0),
        formatarNumeroPtBr(c.secchiM, casas: 2),
        formatarNumeroPtBr(c.a630, casas: 3),
        formatarNumeroPtBr(c.a645, casas: 3),
        formatarNumeroPtBr(c.a665, casas: 3),
        formatarNumeroPtBr(c.a750, casas: 3),
        formatarNumeroPtBr(c.v1Ml, casas: 1),
        formatarNumeroPtBr(c.v2L, casas: 2),
        formatarNumeroPtBr(c.caminhoOptico, casas: 1),
        formatarNumeroPtBr(c.clorofilaA, casas: 3),
        trofico.rotulo,
        enq.geral.name,
      ].join(';');
    });
    return '$cabecalho\n${linhas.join('\n')}';
  }

  Future<Uint8List> gerarPdfCampanha({
    required String campanha,
    required List<ColetaCampo> coletas,
    required List<PontoMonitoramento> pontos,
    required Map<TipoAgua, LimitesConama> configConama,
  }) async {
    final doc = pw.Document();
    final mapaPontos = {for (final p in pontos) p.id: p};

    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        build: (context) => [
          pw.Header(
            level: 0,
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Text('HidroCampo — Relatório de Campanha',
                    style: pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold)),
                pw.Text('Campanha: $campanha'),
              ],
            ),
          ),
          pw.Paragraph(text: avisoResolucaoVigente, style: const pw.TextStyle(fontSize: 9)),
          pw.SizedBox(height: 8),
          ...coletas.map((c) {
            final ponto = mapaPontos[c.pontoId];
            final tipo = ponto?.tipoAgua ?? TipoAgua.doce;
            final enq = avaliarEnquadramentoConama(
              tipoAgua: tipo,
              ph: c.ph,
              oxigenioDissolvido: c.oxigenioDissolvido,
              salinidadePsu: c.salinidadePsu,
              clorofilaA: c.clorofilaA,
              config: configConama,
            );
            final trofico = classificarEstadoTrofico(c.clorofilaA);

            return pw.Container(
              margin: const pw.EdgeInsets.only(bottom: 10),
              padding: const pw.EdgeInsets.all(10),
              decoration: pw.BoxDecoration(
                border: pw.Border.all(color: PdfColors.blueGrey300),
                borderRadius: pw.BorderRadius.circular(6),
              ),
              child: pw.Column(
                crossAxisAlignment: pw.CrossAxisAlignment.start,
                children: [
                  pw.Text(
                    '${ponto?.codigo ?? ""} — ${ponto?.nome ?? "Ponto"} (${formatarDataHoraPtBr(c.dataHora)})',
                    style: pw.TextStyle(fontWeight: pw.FontWeight.bold),
                  ),
                  pw.SizedBox(height: 4),
                  pw.Text(
                    'Temp: ${formatarNumeroPtBr(c.temperaturaC, casas: 1)} °C | Sal: ${formatarNumeroPtBr(c.salinidadePsu, casas: 2)} ‰ | pH: ${formatarNumeroPtBr(c.ph, casas: 2)} | OD: ${formatarNumeroPtBr(c.oxigenioDissolvido, casas: 2)} mg/L',
                  ),
                  pw.Text(
                    'Clorofila-a: ${formatarNumeroPtBr(c.clorofilaA, casas: 3)} µg/L (${trofico.rotulo}) | CONAMA: ${enq.geral.name}',
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
    return doc.save();
  }

  Future<void> imprimirOuCompartilharPdf(Uint8List bytes, String nomeArquivo) async {
    await Printing.sharePdf(bytes: bytes, filename: nomeArquivo);
  }
}
