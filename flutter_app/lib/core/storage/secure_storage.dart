import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';

class SecureStorageService {
  SecureStorageService({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;
  static const _accessTokenKey = 'kf_access_token';
  static const _refreshTokenKey = 'kf_refresh_token';
  static const _sessionKey = 'kf_device_session_key';
  static const _localeKey = 'kf_locale';
  static const _themeKey = 'kf_theme_mode';

  Future<String?> getAccessToken() => _storage.read(key: _accessTokenKey);
  Future<String?> getRefreshToken() => _storage.read(key: _refreshTokenKey);

  Future<void> saveTokens({
    required String access,
    required String refresh,
  }) async {
    await _storage.write(key: _accessTokenKey, value: access);
    await _storage.write(key: _refreshTokenKey, value: refresh);
  }

  Future<void> clearTokens() async {
    await _storage.delete(key: _accessTokenKey);
    await _storage.delete(key: _refreshTokenKey);
  }

  /// Persistent unique device session key to avoid sharing the backend's literal 'guest' cart.
  Future<String> getOrCreateSessionKey() async {
    final existing = await _storage.read(key: _sessionKey);
    if (existing != null && existing.isNotEmpty) return existing;
    final created = const Uuid().v4();
    await _storage.write(key: _sessionKey, value: created);
    return created;
  }

  Future<String?> getSavedLocale() => _storage.read(key: _localeKey);
  Future<void> saveLocale(String code) =>
      _storage.write(key: _localeKey, value: code);

  Future<String?> getSavedThemeMode() => _storage.read(key: _themeKey);
  Future<void> saveThemeMode(String mode) =>
      _storage.write(key: _themeKey, value: mode);
}
