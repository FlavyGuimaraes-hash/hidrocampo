import { jsPDF } from 'jspdf';
import {
  AVISO_RESOLUCAO_VIGENTE,
  avaliarEnquadramentoConama,
  rotuloSemaforo,
  rotuloTipoAgua,
} from '../core/conama';
import { formatarDataHoraPtBr, formatarNumeroPtBr } from '../core/formatters';
import { classificarEstadoTrofico } from '../core/trofico';
import {
  ColetaCampo,
  ConfiguracaoConama,
  EquacaoClorofilaConfig,
  PontoMonitoramento,
} from '../types/hidrocampo';

function dispararDownload(blob: Blob, nomeArquivo: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportarCsv(
  coletas: ColetaCampo[],
  pontos: PontoMonitoramento[],
  configConama: ConfiguracaoConama,
) {
  const mapaPontos = new Map(pontos.map((p) => [p.id, p]));
  const cabecalho = [
    'id',
    'ponto_codigo',
    'ponto_nome',
    'tipo_agua',
    'campanha_nome',
    'data_hora',
    'mare',
    'periodo',
    'status_coleta',
    'temperatura_c',
    'salinidade_psu',
    'ph',
    'oxigenio_dissolvido',
    'saturacao_o2',
    'condutividade_us_cm',
    'secchi_m',
    'a630',
    'a645',
    'a665',
    'a750',
    'v1_ml',
    'v2_l',
    'caminho_optico',
    'clorofila_a',
    'estado_trofico',
    'enquadramento_conama',
    'observacoes',
  ];

  const escapar = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };

  const linhas = coletas.map((c) => {
    const ponto = mapaPontos.get(c.ponto_id);
    const tipo = ponto?.tipo_agua ?? 'doce';
    const conama = avaliarEnquadramentoConama(
      tipo,
      c,
      configConama,
      ponto?.classe_conama_id,
    );
    const trofico = classificarEstadoTrofico(c.clorofila_a);

    return [
      c.id,
      ponto?.codigo ?? '',
      ponto?.nome ?? '',
      rotuloTipoAgua(tipo),
      c.campanha_nome,
      c.data_hora,
      c.mare,
      c.periodo,
      c.status,
      formatarNumeroPtBr(c.temperatura_c, 1),
      formatarNumeroPtBr(c.salinidade_psu, 2),
      formatarNumeroPtBr(c.ph, 2),
      formatarNumeroPtBr(c.oxigenio_dissolvido, 2),
      formatarNumeroPtBr(c.saturacao_o2, 1),
      formatarNumeroPtBr(c.condutividade_us_cm, 1),
      formatarNumeroPtBr(c.secchi_m, 2),
      formatarNumeroPtBr(c.a630, 3),
      formatarNumeroPtBr(c.a645, 3),
      formatarNumeroPtBr(c.a665, 3),
      formatarNumeroPtBr(c.a750, 3),
      formatarNumeroPtBr(c.v1_ml, 1),
      formatarNumeroPtBr(c.v2_l, 2),
      formatarNumeroPtBr(c.caminho_optico, 1),
      formatarNumeroPtBr(c.clorofila_a, 3),
      trofico.rotulo,
      rotuloSemaforo(conama.geral),
      c.observacoes,
    ]
      .map(escapar)
      .join(';');
  });

  const bom = '\uFEFF';
  const conteudo = bom + [cabecalho.join(';'), ...linhas].join('\n');
  dispararDownload(
    new Blob([conteudo], { type: 'text/csv;charset=utf-8;' }),
    `hidrocampo_coletas_${new Date().toISOString().slice(0, 10)}.csv`,
  );
}

export function exportarBackupJson(dados: {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  equacao: EquacaoClorofilaConfig;
  conama: ConfiguracaoConama;
}) {
  const payload = {
    aplicativo: 'HidroCampo',
    versao_esquema: 1,
    exportado_em: new Date().toISOString(),
    ...dados,
  };
  dispararDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `hidrocampo_backup_${new Date().toISOString().slice(0, 10)}.json`,
  );
}

export function exportarPdfCampanha(
  campanhaNome: string,
  coletas: ColetaCampo[],
  pontos: PontoMonitoramento[],
  configConama: ConfiguracaoConama,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const mapaPontos = new Map(pontos.map((p) => [p.id, p]));
  let y = 18;

  doc.setFillColor(12, 74, 110);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('HidroCampo — Relatório de Campanha', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `${campanhaNome || 'Todas as campanhas'} • Emitido em ${formatarDataHoraPtBr(new Date().toISOString())}`,
    14,
    21,
  );

  y = 36;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(8.5);
  const linhasAviso = doc.splitTextToSize(AVISO_RESOLUCAO_VIGENTE, 182);
  doc.text(linhasAviso, 14, y);
  y += linhasAviso.length * 4 + 6;

  coletas.forEach((c, index) => {
    const ponto = mapaPontos.get(c.ponto_id);
    const tipo = ponto?.tipo_agua ?? 'doce';
    const conama = avaliarEnquadramentoConama(
      tipo,
      c,
      configConama,
      ponto?.classe_conama_id,
    );
    const trofico = classificarEstadoTrofico(c.clorofila_a);

    if (y > 245) {
      doc.addPage();
      y = 18;
    }

    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, y, 182, 48, 2, 2, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(
      `${index + 1}. ${ponto ? `${ponto.codigo} — ${ponto.nome}` : 'Ponto'} (${rotuloTipoAgua(tipo)})`,
      18,
      y + 7,
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Data/Hora: ${formatarDataHoraPtBr(c.data_hora)} | Maré: ${c.mare} | Período: ${c.periodo} | Status: ${c.status}`,
      18,
      y + 13,
    );

    doc.setTextColor(15, 23, 42);
    doc.text(
      `Temp: ${formatarNumeroPtBr(c.temperatura_c, 1)} °C   |   Salinidade: ${formatarNumeroPtBr(c.salinidade_psu, 2)} ‰   |   pH: ${formatarNumeroPtBr(c.ph, 2)}   |   OD: ${formatarNumeroPtBr(c.oxigenio_dissolvido, 2)} mg/L`,
      18,
      y + 20,
    );
    doc.text(
      `Sat. O2: ${formatarNumeroPtBr(c.saturacao_o2, 1)} %   |   Condutividade: ${formatarNumeroPtBr(c.condutividade_us_cm, 0)} µS/cm   |   Secchi: ${formatarNumeroPtBr(c.secchi_m, 2)} m`,
      18,
      y + 26,
    );
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Clorofila-a: ${formatarNumeroPtBr(c.clorofila_a, 3)} µg/L (${trofico.rotulo})   |   CONAMA 357/2005: ${rotuloSemaforo(conama.geral)}`,
      18,
      y + 33,
    );

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const obs = doc.splitTextToSize(`Obs.: ${c.observacoes || 'Sem observações.'}`, 174);
    doc.text(obs.slice(0, 2), 18, y + 40);

    y += 54;
  });

  const slug = (campanhaNome || 'geral')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`hidrocampo_${slug || 'campanha'}.pdf`);
}
