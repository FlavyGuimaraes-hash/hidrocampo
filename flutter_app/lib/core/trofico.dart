enum NivelTrofico {
  ultraoligotrofico,
  oligotrofico,
  mesotrofico,
  eutrofico,
  supereutrofico,
  hipereutrofico,
  indisponivel,
}

class ClassificacaoTrofica {
  final NivelTrofico nivel;
  final String rotulo;
  final String faixa;
  final String descricao;

  const ClassificacaoTrofica({
    required this.nivel,
    required this.rotulo,
    required this.faixa,
    required this.descricao,
  });
}

/// Classificação indicativa por clorofila-a (µg/L) — Lamparelli / CETESB.
ClassificacaoTrofica classificarEstadoTrofico(double? clorofilaA) {
  if (clorofilaA == null || clorofilaA.isNaN) {
    return const ClassificacaoTrofica(
      nivel: NivelTrofico.indisponivel,
      rotulo: 'Sem medição',
      faixa: '—',
      descricao: 'Informe as absorbâncias para classificar o estado trófico.',
    );
  }

  final valor = clorofilaA < 0 ? 0.0 : clorofilaA;

  if (valor <= 1.17) {
    return const ClassificacaoTrofica(
      nivel: NivelTrofico.ultraoligotrofico,
      rotulo: 'Ultraoligotrófico',
      faixa: '≤ 1,17 µg/L',
      descricao: 'Produtividade primária muito baixa e baixa biomassa fitoplanctônica.',
    );
  }
  if (valor <= 3.24) {
    return const ClassificacaoTrofica(
      nivel: NivelTrofico.oligotrofico,
      rotulo: 'Oligotrófico',
      faixa: '1,18 a 3,24 µg/L',
      descricao: 'Águas limpas de baixa produtividade biológica.',
    );
  }
  if (valor <= 11.03) {
    return const ClassificacaoTrofica(
      nivel: NivelTrofico.mesotrofico,
      rotulo: 'Mesotrófico',
      faixa: '3,25 a 11,03 µg/L',
      descricao: 'Produtividade intermediária com enriquecimento moderado.',
    );
  }
  if (valor <= 30.55) {
    return const ClassificacaoTrofica(
      nivel: NivelTrofico.eutrofico,
      rotulo: 'Eutrófico',
      faixa: '11,04 a 30,55 µg/L',
      descricao: 'Alta produtividade primária e elevada biomassa algal.',
    );
  }
  if (valor <= 69.05) {
    return const ClassificacaoTrofica(
      nivel: NivelTrofico.supereutrofico,
      rotulo: 'Supereutrófico',
      faixa: '30,56 a 69,05 µg/L',
      descricao: 'Enriquecimento severo e risco elevado de florações.',
    );
  }
  return const ClassificacaoTrofica(
    nivel: NivelTrofico.hipereutrofico,
    rotulo: 'Hipereutrófico',
    faixa: '> 69,05 µg/L',
    descricao: 'Ambiente fortemente impactado por eutrofização.',
  );
}
