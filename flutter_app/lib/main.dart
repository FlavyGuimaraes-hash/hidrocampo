import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'features/clorofila/clorofila_screen.dart';
import 'features/coleta/nova_coleta_screen.dart';
import 'features/historico/historico_screen.dart';
import 'features/inicio/inicio_screen.dart';
import 'features/mapa/mapa_screen.dart';
import 'providers/hidrocampo_providers.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: HidroCampoApp()));
}

final _router = GoRouter(
  initialLocation: '/',
  routes: [
    StatefulShellRoute.indexedStack(
      builder: (context, state, navigationShell) {
        return Scaffold(
          body: navigationShell,
          bottomNavigationBar: NavigationBar(
            selectedIndex: navigationShell.currentIndex,
            onDestinationSelected: navigationShell.goBranch,
            destinations: const [
              NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Início'),
              NavigationDestination(icon: Icon(Icons.add_circle_outline), selectedIcon: Icon(Icons.add_circle), label: 'Nova coleta'),
              NavigationDestination(icon: Icon(Icons.science_outlined), selectedIcon: Icon(Icons.science), label: 'Clorofila'),
              NavigationDestination(icon: Icon(Icons.map_outlined), selectedIcon: Icon(Icons.map), label: 'Mapa'),
              NavigationDestination(icon: Icon(Icons.analytics_outlined), selectedIcon: Icon(Icons.analytics), label: 'Histórico'),
            ],
          ),
        );
      },
      branches: [
        StatefulShellBranch(routes: [GoRoute(path: '/', builder: (_, __) => const InicioScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: '/nova-coleta', builder: (_, __) => const NovaColetaScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: '/clorofila', builder: (_, __) => const ClorofilaScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: '/mapa', builder: (_, __) => const MapaScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: '/historico', builder: (_, __) => const HistoricoScreen())]),
      ],
    ),
  ],
);

class HidroCampoApp extends ConsumerWidget {
  const HidroCampoApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeModeProvider);
    final schemeLight = ColorScheme.fromSeed(
      seedColor: const Color(0xFF0369A1),
      secondary: const Color(0xFF059669),
      brightness: Brightness.light,
    );
    final schemeDark = ColorScheme.fromSeed(
      seedColor: const Color(0xFF0284C7),
      secondary: const Color(0xFF10B981),
      brightness: Brightness.dark,
    );

    return MaterialApp.router(
      title: 'HidroCampo',
      debugShowCheckedModeBanner: false,
      locale: const Locale('pt', 'BR'),
      supportedLocales: const [Locale('pt', 'BR')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      themeMode: themeMode,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: schemeLight,
        inputDecorationTheme: const InputDecorationTheme(border: OutlineInputBorder()),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme: schemeDark,
        inputDecorationTheme: const InputDecorationTheme(border: OutlineInputBorder()),
      ),
      routerConfig: _router,
    );
  }
}
