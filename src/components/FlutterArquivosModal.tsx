import { Check, Copy, X } from 'lucide-react';
import { useState } from 'react';

interface FlutterArquivosModalProps {
  aberto: boolean;
  onFechar: () => void;
}

const SNIPPETS: { titulo: string; caminho: string; conteudo: string }[] = [
  {
    titulo: 'pubspec.yaml',
    caminho: 'flutter_app/pubspec.yaml',
    conteudo: `dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter
  flutter_riverpod: ^2.6.1
  go_router: ^14.6.2
  drift: ^2.22.1
  sqlite3_flutter_libs: ^0.5.26
  path_provider: ^2.1.5
  path: ^1.9.0
  supabase_flutter: ^2.8.1
  geolocator: ^13.0.2
  image_picker: ^1.1.2
  flutter_map: ^7.0.2
  latlong2: ^0.9.1
  fl_chart: ^0.69.2
  intl: ^0.19.0
  pdf: ^3.11.1
  printing: ^5.13.4
  share_plus: ^10.1.3`,
  },
  {
    titulo: 'Permissões Android (AndroidManifest.xml)',
    caminho: 'flutter_app/android/app/src/main/AndroidManifest.xml',
    conteudo: `<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.INTERNET" />`,
  },
  {
    titulo: 'Permissões iOS (Info.plist)',
    caminho: 'flutter_app/ios/Runner/Info.plist',
    conteudo: `<key>NSLocationWhenInUseUsageDescription</key>
<string>O HidroCampo usa sua localização para registrar as coordenadas GPS dos pontos de coleta em campo.</string>
<key>NSCameraUsageDescription</key>
<string>O HidroCampo usa a câmera para fotografar o ponto de monitoramento durante a coleta.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>O HidroCampo acessa a galeria para anexar registros fotográficos às coletas.</string>`,
  },
  {
    titulo: 'Estrutura do Projeto Flutter',
    caminho: 'flutter_app/',
    conteudo: `flutter_app/
├── pubspec.yaml
├── android/app/src/main/AndroidManifest.xml
├── ios/Runner/Info.plist
├── lib/
│   ├── main.dart (Material 3, Riverpod, go_router com 5 abas)
│   ├── core/
│   │   ├── clorofila.dart
│   │   ├── conama.dart
│   │   ├── trofico.dart
│   │   └── formatadores.dart
│   ├── models/
│   │   ├── ponto_monitoramento.dart
│   │   └── coleta_campo.dart (campos snake_case)
│   ├── repositories/
│   │   ├── data_repository.dart (interface única)
│   │   ├── drift_database.dart (SQLite local)
│   │   ├── drift_data_repository.dart (seed 15/10/2026)
│   │   └── supabase_data_repository.dart (adaptador Supabase)
│   ├── services/
│   │   ├── localizacao_service.dart (geolocator)
│   │   ├── foto_service.dart (image_picker ~1280px)
│   │   └── export_service.dart (CSV + PDF/printing)
│   ├── providers/
│   │   └── hidrocampo_providers.dart
│   └── features/
│       ├── inicio/inicio_screen.dart
│       ├── coleta/nova_coleta_screen.dart
│       ├── clorofila/clorofila_screen.dart
│       ├── mapa/mapa_screen.dart (flutter_map OSM)
│       └── historico/historico_screen.dart (fl_chart + PDF)
└── test/
    └── core_rules_test.dart`,
  },
];

export function FlutterArquivosModal({ aberto, onFechar }: FlutterArquivosModalProps) {
  const [copiadoIdx, setCopiadoIdx] = useState<number | null>(null);

  if (!aberto) return null;

  const copiar = async (texto: string, idx: number) => {
    await navigator.clipboard.writeText(texto);
    setCopiadoIdx(idx);
    setTimeout(() => setCopiadoIdx(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="hc-card max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-white p-6 dark:bg-[#0F2E3D]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--hc-text)]">
              Código-Fonte Flutter (Dart / Material 3)
            </h2>
            <p className="mt-1 text-sm text-[var(--hc-text-muted)]">
              Todos os arquivos Dart, `pubspec.yaml`, testes unitários e permissões nativas foram gerados na pasta{' '}
              <code className="font-mono-num text-xs">flutter_app/</code> do projeto.
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--hc-text-muted)] hover:bg-cyan-500/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {SNIPPETS.map((item, idx) => (
            <div
              key={item.titulo}
              className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 dark:bg-slate-950">
                <div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {item.titulo}
                  </span>
                  <span className="ml-2 font-mono-num text-xs text-slate-500">
                    {item.caminho}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copiar(item.conteudo, idx)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copiadoIdx === idx ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono-num text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {item.conteudo}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
