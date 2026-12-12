import 'package:flutter_test/flutter_test.dart';
import 'package:hidrocampo/core/clorofila.dart';
import 'package:hidrocampo/core/conama.dart';
import 'package:hidrocampo/core/trofico.dart';

void main() {
  group('clorofila.dart — Fórmula tricromática', () {
    test('P1 (15/10/2026) deve resultar aproximadamente em 0,974 µg/L', () {
      final res = calcularClorofilaA(
        a630: 0.014,
        a645: 0.010,
        a665: 0.004,
        a750: 0.007,
        v1Ml: 10,
        v2L: 0.25,
        caminhoOptico: 1,
      );

      expect(res.valido, isTrue);
      expect(res.resultadoNegativo, isFalse);
      expect(res.clorofilaFinalUgL, closeTo(0.974, 0.001));
    });

    test('P2 (15/10/2026) deve resultar aproximadamente em 2,517 µg/L', () {
      final res = calcularClorofilaA(
        a630: 0.011,
        a645: 0.014,
        a665: 0.008,
        a750: 0.010,
        v1Ml: 10,
        v2L: 0.25,
        caminhoOptico: 1,
      );

      expect(res.valido, isTrue);
      expect(res.resultadoNegativo, isFalse);
      expect(res.clorofilaFinalUgL, closeTo(2.517, 0.001));
    });

    test('Resultado negativo sinaliza aviso e zera valor final', () {
      final res = calcularClorofilaA(
        a630: 0.020,
        a645: 0.020,
        a665: 0.001,
        a750: 0.030,
        v1Ml: 10,
        v2L: 0.25,
        caminhoOptico: 1,
      );

      expect(res.resultadoNegativo, isTrue);
      expect(res.clorofilaBrutaUgL, lessThan(0));
      expect(res.clorofilaFinalUgL, equals(0.0));
    });
  });

  group('conama.dart — Enquadramento CONAMA nº 357/2005', () {
    test('Água doce atende quando todos os parâmetros estão na faixa', () {
      final enq = avaliarEnquadramentoConama(
        tipoAgua: TipoAgua.doce,
        ph: 7.1,
        oxigenioDissolvido: 5.8,
        salinidadePsu: 0.2,
        clorofilaA: 0.974,
      );
      expect(enq.geral, equals(SemaforoConama.atende));
    });

    test('Água salobra não atende quando OD está abaixo de 5,0 mg/L', () {
      final enq = avaliarEnquadramentoConama(
        tipoAgua: TipoAgua.salobra,
        ph: 7.5,
        oxigenioDissolvido: 4.1,
        salinidadePsu: 14.8,
        clorofilaA: 2.517,
      );
      expect(enq.geral, equals(SemaforoConama.naoAtende));
    });
  });

  group('trofico.dart — Estado trófico', () {
    test('Classifica P1 (0,974) como Ultraoligotrófico e P2 (2,517) como Oligotrófico', () {
      expect(
        classificarEstadoTrofico(0.974).nivel,
        equals(NivelTrofico.ultraoligotrofico),
      );
      expect(
        classificarEstadoTrofico(2.517).nivel,
        equals(NivelTrofico.oligotrofico),
      );
    });
  });
}
