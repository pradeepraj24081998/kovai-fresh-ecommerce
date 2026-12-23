import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../models/app_models.dart';

class LocaleNotifier extends Notifier<Locale> {
  @override
  Locale build() => const Locale('en');

  Future<void> setLocale(String code) async {
    state = Locale(code);
    await ref.read(secureStorageProvider).saveLocale(code);
  }
}

final localeProvider =
    NotifierProvider<LocaleNotifier, Locale>(LocaleNotifier.new);

class ThemeModeNotifier extends Notifier<ThemeMode> {
  @override
  ThemeMode build() => ThemeMode.system;

  void setMode(ThemeMode mode) {
    state = mode;
    ref.read(secureStorageProvider).saveThemeMode(mode.name);
  }
}

final themeModeProvider =
    NotifierProvider<ThemeModeNotifier, ThemeMode>(ThemeModeNotifier.new);

final storeSettingsProvider = FutureProvider<StoreSettingsModel>((ref) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.storeSettings);
  return StoreSettingsModel.fromJson(res.data as Map<String, dynamic>);
});

class AuthState {
  const AuthState({
    this.user,
    this.isInitialized = false,
    this.isLoading = false,
    this.error,
  });

  final AppUser? user;
  final bool isInitialized;
  final bool isLoading;
  final String? error;

  bool get isAuthenticated => user != null;
}

class AuthNotifier extends Notifier<AuthState> {
  @override
  AuthState build() {
    Future.microtask(() {
      ref.read(onSessionExpiredProvider.notifier).setCallback(() {
        state = const AuthState(user: null, isInitialized: true);
      });
      restoreSession();
    });
    return const AuthState();
  }

  Future<void> restoreSession() async {
    final storage = ref.read(secureStorageProvider);
    final savedLocale = await storage.getSavedLocale();
    if (savedLocale != null && savedLocale.isNotEmpty) {
      ref.read(localeProvider.notifier).setLocale(savedLocale);
    }

    final token = await storage.getAccessToken();
    if (token == null || token.isEmpty) {
      state = const AuthState(isInitialized: true);
      return;
    }

    try {
      final dio = ref.read(dioProvider);
      final res = await dio.get(ApiEndpoints.me);
      final user = AppUser.fromJson(res.data as Map<String, dynamic>);
      state = AuthState(user: user, isInitialized: true);
    } catch (_) {
      await storage.clearTokens();
      state = const AuthState(isInitialized: true);
    }
  }

  Future<bool> login({
    required String email,
    required String password,
  }) async {
    state = AuthState(
      user: state.user,
      isInitialized: true,
      isLoading: true,
    );
    try {
      final dio = ref.read(dioProvider);
      final storage = ref.read(secureStorageProvider);
      final res = await dio.post(
        ApiEndpoints.login,
        data: {'email': email.trim().toLowerCase(), 'password': password},
      );
      final data = res.data as Map<String, dynamic>;
      await storage.saveTokens(
        access: data['access'] as String,
        refresh: data['refresh'] as String,
      );
      final user = AppUser.fromJson(data['user'] as Map<String, dynamic>);
      state = AuthState(user: user, isInitialized: true);
      return true;
    } on DioException catch (e) {
      state = AuthState(
        isInitialized: true,
        error: ApiException.fromDio(e).message,
      );
      return false;
    }
  }

  Future<bool> register({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    required String phone,
  }) async {
    state = const AuthState(isInitialized: true, isLoading: true);
    try {
      final dio = ref.read(dioProvider);
      await dio.post(
        ApiEndpoints.register,
        data: {
          'email': email.trim().toLowerCase(),
          'password': password,
          'first_name': firstName.trim(),
          'last_name': lastName.trim(),
          'phone': phone.trim(),
          'role': 'CUSTOMER',
        },
      );
      return await login(email: email, password: password);
    } on DioException catch (e) {
      state = AuthState(
        isInitialized: true,
        error: ApiException.fromDio(e).message,
      );
      return false;
    }
  }

  Future<void> logout() async {
    await ref.read(secureStorageProvider).clearTokens();
    state = const AuthState(isInitialized: true);
  }
}

final authProvider =
    NotifierProvider<AuthNotifier, AuthState>(AuthNotifier.new);
