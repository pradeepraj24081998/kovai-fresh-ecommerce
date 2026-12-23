import 'package:flutter/material.dart';

class AppTheme {
  // Fresh supermarket emerald palette
  static const Color primaryEmerald = Color(0xFF059669);
  static const Color primaryDark = Color(0xFF047857);
  static const Color accentAmber = Color(0xFFF59E0B);
  static const Color surfaceLight = Color(0xFFF7FAF8);
  static const Color surfaceDark = Color(0xFF0F1713);
  static const Color cardDark = Color(0xFF17221C);

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: primaryEmerald,
      brightness: Brightness.light,
      primary: primaryEmerald,
      secondary: accentAmber,
      surface: Colors.white,
    );
    return _buildTheme(scheme, scaffoldBg: surfaceLight);
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: primaryEmerald,
      brightness: Brightness.dark,
      primary: const Color(0xFF34D399),
      secondary: accentAmber,
      surface: cardDark,
    );
    return _buildTheme(scheme, scaffoldBg: surfaceDark);
  }

  static ThemeData _buildTheme(ColorScheme scheme,
      {required Color scaffoldBg}) {
    final isDark = scheme.brightness == Brightness.dark;
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: scaffoldBg,
      fontFamilyFallback: const ['Noto Sans Tamil', 'Roboto', 'sans-serif'],
      appBarTheme: AppBarTheme(
        backgroundColor: isDark ? cardDark : Colors.white,
        foregroundColor: scheme.onSurface,
        elevation: 0,
        scrolledUnderElevation: 1,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: isDark ? cardDark : Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(
            color: isDark
                ? Colors.white.withValues(alpha: 0.08)
                : const Color(0xFFE5ECE8),
          ),
        ),
        margin: EdgeInsets.zero,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark
            ? Colors.white.withValues(alpha: 0.06)
            : const Color(0xFFF1F5F3),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: scheme.primary, width: 1.5),
        ),
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          textStyle: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size.fromHeight(48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: isDark ? cardDark : Colors.white,
        indicatorColor: scheme.primary.withValues(alpha: 0.14),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
      chipTheme: ChipThemeData(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      ),
    );
  }
}
