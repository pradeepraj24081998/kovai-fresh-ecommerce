import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/app_config.dart';
import '../storage/secure_storage.dart';
import 'api_endpoints.dart';

final secureStorageProvider = Provider<SecureStorageService>(
  (ref) => SecureStorageService(),
);

final deviceSessionKeyProvider = FutureProvider<String>((ref) async {
  return ref.read(secureStorageProvider).getOrCreateSessionKey();
});

class SessionExpiredNotifier extends Notifier<void Function()?> {
  @override
  void Function()? build() => null;

  void setCallback(void Function()? cb) => state = cb;
}

final onSessionExpiredProvider =
    NotifierProvider<SessionExpiredNotifier, void Function()?>(
  SessionExpiredNotifier.new,
);

final dioProvider = Provider<Dio>((ref) {
  final storage = ref.read(secureStorageProvider);
  final dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: AppConfig.connectTimeout,
      receiveTimeout: AppConfig.receiveTimeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    ),
  );

  dio.interceptors.add(
    _QueuedAuthInterceptor(
      dio: dio,
      storage: storage,
      onSessionExpired: () => ref.read(onSessionExpiredProvider)?.call(),
    ),
  );

  dio.interceptors.add(_IdempotentGetRetryInterceptor(dio: dio));

  return dio;
});

/// Queues concurrent 401 requests so only ONE `/auth/refresh/` call fires,
/// persisting BOTH rotated access and refresh tokens.
class _QueuedAuthInterceptor extends QueuedInterceptor {
  _QueuedAuthInterceptor({
    required this.dio,
    required this.storage,
    required this.onSessionExpired,
  });

  final Dio dio;
  final SecureStorageService storage;
  final void Function() onSessionExpired;

  bool _isPublicAuthPath(String path) =>
      path.contains(ApiEndpoints.login) ||
      path.contains(ApiEndpoints.register) ||
      path.contains(ApiEndpoints.refresh);

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (!_isPublicAuthPath(options.path)) {
      final token = await storage.getAccessToken();
      if (token != null && token.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $token';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final status = err.response?.statusCode;
    final options = err.requestOptions;

    if (status != 401 ||
        _isPublicAuthPath(options.path) ||
        options.extra['retried_auth'] == true) {
      handler.next(err);
      return;
    }

    final refreshToken = await storage.getRefreshToken();
    if (refreshToken == null || refreshToken.isEmpty) {
      await storage.clearTokens();
      onSessionExpired();
      handler.next(err);
      return;
    }

    try {
      final refreshDio = Dio(
        BaseOptions(
          baseUrl: AppConfig.apiBaseUrl,
          connectTimeout: AppConfig.connectTimeout,
          receiveTimeout: AppConfig.receiveTimeout,
          headers: {'Content-Type': 'application/json'},
        ),
      );
      final res = await refreshDio.post(
        ApiEndpoints.refresh,
        data: {'refresh': refreshToken},
      );
      final newAccess = res.data['access'] as String;
      final newRefresh = (res.data['refresh'] as String?) ?? refreshToken;

      await storage.saveTokens(access: newAccess, refresh: newRefresh);

      final retryOptions = options..extra['retried_auth'] = true;
      retryOptions.headers['Authorization'] = 'Bearer $newAccess';
      final response = await dio.fetch(retryOptions);
      handler.resolve(response);
    } catch (_) {
      await storage.clearTokens();
      onSessionExpired();
      handler.next(err);
    }
  }
}

/// Retries idempotent GET requests up to 2 times with exponential backoff.
class _IdempotentGetRetryInterceptor extends Interceptor {
  _IdempotentGetRetryInterceptor({required this.dio});
  final Dio dio;

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final req = err.requestOptions;
    final isGet = req.method.toUpperCase() == 'GET';
    final status = err.response?.statusCode;
    final retryable =
        status == 502 || status == 503 || status == 504;

    final attempt = (req.extra['retry_attempt'] as int?) ?? 0;
    if (isGet && retryable && attempt < 2) {
      req.extra['retry_attempt'] = attempt + 1;
      await Future.delayed(Duration(milliseconds: 350 * (attempt + 1)));
      try {
        final response = await dio.fetch(req);
        handler.resolve(response);
        return;
      } catch (e) {
        if (e is DioException) {
          handler.next(e);
          return;
        }
      }
    }
    handler.next(err);
  }
}
