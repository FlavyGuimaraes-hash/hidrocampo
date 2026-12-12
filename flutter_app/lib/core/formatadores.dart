import 'package:intl/intl.dart';

String formatarNumeroPtBr(double? valor, {int casas = 2}) {
  if (valor == null || valor.isNaN) return '—';
  final pattern = casas > 0 ? '#,##0.${'0' * casas}' : '#,##0';
  return NumberFormat(pattern, 'pt_BR').format(valor);
}

double? parseNumeroPtBr(String texto) {
  final limpo = texto.trim().replaceAll(' ', '');
  if (limpo.isEmpty) return null;
  String normalizado = limpo;
  if (limpo.contains(',') && limpo.contains('.')) {
    normalizado = limpo.replaceAll('.', '').replaceAll(',', '.');
  } else if (limpo.contains(',')) {
    normalizado = limpo.replaceAll(',', '.');
  }
  return double.tryParse(normalizado);
}

String formatarDataHoraPtBr(DateTime dt) {
  return DateFormat('dd/MM/yyyy HH:mm', 'pt_BR').format(dt);
}
