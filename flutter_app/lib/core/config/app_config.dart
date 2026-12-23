import 'package:flutter/foundation.dart';

class AppConfig {
  static const String _envBaseUrl = String.fromEnvironment('API_BASE_URL');

  /// Root origin (e.g. `http://10.0.2.2:8000` or `https://api.example.com`).
  static String get origin {
    if (_envBaseUrl.isNotEmpty) {
      final cleaned = _envBaseUrl.endsWith('/')
          ? _envBaseUrl.substring(0, _envBaseUrl.length - 1)
          : _envBaseUrl;
      if (cleaned.endsWith('/api/v1')) {
        return cleaned.substring(0, cleaned.length - '/api/v1'.length);
      }
      return cleaned;
    }
    if (kIsWeb) return 'http://127.0.0.1:8000';
    // Works on physical Android/iOS USB devices with `adb reverse tcp:8000 tcp:8000`,
    // iOS Simulator, and desktop. For Android Emulator use:
    // `--dart-define=API_BASE_URL=http://10.0.2.2:8000`
    // For Wi-Fi physical device use:
    // `--dart-define=API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000`
    return 'http://127.0.0.1:8000';
  }

  /// API v1 base URL (no trailing slash).
  static String get apiBaseUrl => '$origin/api/v1';

  static const Duration connectTimeout = Duration(seconds: 6);
  static const Duration receiveTimeout = Duration(seconds: 12);
  static const Duration searchDebounce = Duration(milliseconds: 300);

  /// Normalizes relative `/media/...` paths returned by Django ImageFields.
  static String resolveMediaUrl(String? raw) {
    if (raw == null || raw.trim().isEmpty) return '';
    final value = raw.trim();
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }
    return value.startsWith('/') ? '$origin$value' : '$origin/$value';
  }
}
