import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { avaliarEnquadramentoConama, rotuloTipoAgua } from '../core/conama';
import {
  formatarCoordenada,
  formatarDataHoraPtBr,
  formatarNumeroPtBr,
} from '../core/formatters';
import { classificarEstadoTrofico } from '../core/trofico';
import {
  ColetaCampo,
  ConfiguracaoConama,
  PontoMonitoramento,
} from '../types/hidrocampo';
import { ConamaSemaforo } from './ConamaSemaforo';

interface MapaViewProps {
  pontos: PontoMonitoramento[];
  coletas: ColetaCampo[];
  configConama: ConfiguracaoConama;
  temaEscuro: boolean;
  onIrParaNovaColeta: (pontoId: string) => void;
  onIrParaHistorico: (pontoId: string) => void;
}

export function MapaView({
  pontos,
  coletas,
  configConama,
  temaEscuro,
  onIrParaNovaColeta,
  onIrParaHistorico,
}: MapaViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<string>(
    pontos[0]?.id ?? '',
  );

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center:
        pontos.length > 0
          ? [pontos[0].latitude, pontos[0].longitude]
          : [-2.4908, -44.1494],
      zoom: 13,
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Tiles OpenStreetMap sem necessidade de chave de API (tema escuro aplicado via filtro CSS)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    tileLayerRef.current = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      },
    ).addTo(map);
  }, [temaEscuro]);

  // Marcadores circulares com anel colorido pelo semáforo e pulso suave
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    const bounds: L.LatLngExpression[] = [];

    pontos.forEach((p) => {
      const ultima = coletas.find((c) => c.ponto_id === p.id);
      const status = ultima
        ? avaliarEnquadramentoConama(p.tipo_agua, ultima, configConama, p.classe_conama_id).geral
        : 'sem_padrao';

      const corHex =
        status === 'atende'
          ? '#10B981'
          : status === 'nao_atende'
            ? '#EF4444'
            : '#94A3B8';

      const icone = L.divIcon({
        className: '',
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        html: `
          <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
            <span class="hc-marker-pulse" style="position:absolute;width:36px;height:36px;border-radius:9999px;border:2px solid ${corHex};background:${corHex}22;"></span>
            <span style="position:relative;width:28px;height:28px;border-radius:9999px;background:${temaEscuro ? '#0B1F2A' : '#FFFFFF'};border:2.5px solid ${corHex};color:${temaEscuro ? '#E6FFFB' : '#0F172A'};font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
              ${p.codigo}
            </span>
          </div>
        `,
      });

      const marker = L.marker([p.latitude, p.longitude], { icon: icone }).addTo(map);
      marker.on('click', () => setPontoSelecionadoId(p.id));
      bounds.push([p.latitude, p.longitude]);
    });

    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [52, 52] });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }
  }, [pontos, coletas, configConama, temaEscuro]);

  const pontoAtivo = pontos.find((p) => p.id === pontoSelecionadoId) ?? pontos[0];
  const ultimaAtiva = pontoAtivo
    ? coletas.find((c) => c.ponto_id === pontoAtivo.id) ?? null
    : null;
  const enqAtivo =
    pontoAtivo && ultimaAtiva
      ? avaliarEnquadramentoConama(
          pontoAtivo.tipo_agua,
          ultimaAtiva,
          configConama,
          pontoAtivo.classe_conama_id,
        )
      : null;
  const troficoAtivo = classificarEstadoTrofico(ultimaAtiva?.clorofila_a);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--hc-text)]">
            Mapa de Estações
          </h1>
          <p className="text-sm text-[var(--hc-text-muted)]">
            Marcadores circulares com anel colorido pelo enquadramento CONAMA nº 357/2005.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--hc-text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#10B981]" aria-hidden="true" />
            Atende
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#EF4444]" aria-hidden="true" />
            Não atende
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#94A3B8]" aria-hidden="true" />
            Sem padrão
          </span>
          <button
            type="button"
            onClick={() => {
              if (!mapRef.current || pontos.length === 0) return;
              const bounds = pontos.map((p) => [p.latitude, p.longitude] as [number, number]);
              if (bounds.length > 1) {
                mapRef.current.fitBounds(L.latLngBounds(bounds), { padding: [52, 52] });
              } else {
                mapRef.current.setView(bounds[0], 14);
              }
            }}
            className="hc-btn-secondary min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            Centralizar pontos
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="hc-card overflow-hidden p-1.5 lg:col-span-8">
          <div ref={containerRef} className="h-[420px] w-full rounded-xl lg:h-[520px]" />
        </div>

        <div className="space-y-4 lg:col-span-4">
          {pontoAtivo ? (
            <div className="hc-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[var(--hc-text)]">
                    {pontoAtivo.codigo} — {pontoAtivo.nome}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--hc-text-muted)]">
                    {enqAtivo?.referencia_classe.split(' (')[0] ??
                      rotuloTipoAgua(pontoAtivo.tipo_agua)}{' '}
                    ·{' '}
                    <span className="font-mono-num">
                      {formatarCoordenada(pontoAtivo.latitude)},{' '}
                      {formatarCoordenada(pontoAtivo.longitude)}
                    </span>
                  </p>
                </div>
                {enqAtivo ? (
                  <ConamaSemaforo status={enqAtivo.geral} compacto />
                ) : (
                  <ConamaSemaforo status="sem_padrao" compacto />
                )}
              </div>

              {ultimaAtiva ? (
                <div className="mt-4 space-y-3 border-t border-[var(--hc-border-subtle)] pt-4">
                  <div className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                    Última coleta: {formatarDataHoraPtBr(ultimaAtiva.data_hora)}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--hc-border-subtle)] bg-slate-50/70 p-3 font-mono-num text-xs dark:bg-[#0B1F2A]/60">
                    <div>
                      <span className="text-[var(--hc-text-muted)]">Cl-a:</span>{' '}
                      <strong className="text-cyan-700 dark:text-[#2DD4BF]">
                        {formatarNumeroPtBr(ultimaAtiva.clorofila_a, 3)} µg/L
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--hc-text-muted)]">OD:</span>{' '}
                      <strong>
                        {formatarNumeroPtBr(ultimaAtiva.oxigenio_dissolvido, 2)} mg/L
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--hc-text-muted)]">pH:</span>{' '}
                      <strong>{formatarNumeroPtBr(ultimaAtiva.ph, 2)}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--hc-text-muted)]">Salin.:</span>{' '}
                      <strong>
                        {formatarNumeroPtBr(ultimaAtiva.salinidade_psu, 2)} ‰
                      </strong>
                    </div>
                  </div>
                  <div className="text-xs text-[var(--hc-text-muted)]">
                    Estado trófico:{' '}
                    <strong className="text-[var(--hc-text)]">
                      {troficoAtivo.rotulo}
                    </strong>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[var(--hc-text-muted)]">
                  Nenhuma coleta registrada para este ponto ainda.
                </p>
              )}

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => onIrParaNovaColeta(pontoAtivo.id)}
                  className="hc-btn-primary min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs"
                >
                  Nova coleta
                </button>
                <button
                  type="button"
                  onClick={() => onIrParaHistorico(pontoAtivo.id)}
                  className="hc-btn-secondary min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  Ver histórico
                </button>
              </div>
            </div>
          ) : (
            <div className="hc-card flex flex-col items-center p-8 text-center">
              <MapPin className="h-8 w-8 text-cyan-500/60" aria-hidden="true" />
              <p className="mt-2 text-sm text-[var(--hc-text-muted)]">
                Nenhum ponto disponível.
              </p>
            </div>
          )}

          <div className="hc-card p-4">
            <h3 className="mb-2 text-xs font-semibold text-[var(--hc-text-muted)]">
              Estações cadastradas
            </h3>
            <div className="divide-y divide-[var(--hc-border-subtle)]">
              {pontos.map((p) => {
                const selecionada = p.id === pontoAtivo?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPontoSelecionadoId(p.id);
                      mapRef.current?.setView([p.latitude, p.longitude], 15);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between px-2 py-2 text-left text-sm transition-colors ${
                      selecionada
                        ? 'font-semibold text-cyan-700 dark:text-[#2DD4BF]'
                        : 'text-[var(--hc-text)] hover:text-cyan-600'
                    }`}
                  >
                    <span>
                      {p.codigo} — {p.nome}
                    </span>
                    <span className="font-mono-num text-xs text-[var(--hc-text-muted)]">
                      {formatarCoordenada(p.latitude)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
