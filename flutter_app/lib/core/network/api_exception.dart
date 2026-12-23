import 'package:dio/dio.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  const ApiException(this.message, {this.statusCode});

  factory ApiException.fromDio(DioException error) {
    final status = error.response?.statusCode;
    final data = error.response?.data;

    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.sendTimeout) {
      return const ApiException(
        'Connection timed out. Please check your internet and try again.',
      );
    }

    if (error.type == DioExceptionType.connectionError) {
      return const ApiException(
        'Unable to reach the server. Check that the backend is running.',
      );
    }

    if (data is Map<String, dynamic>) {
      if (data['error'] != null) {
        return ApiException(data['error'].toString(), statusCode: status);
      }
      if (data['detail'] != null) {
        return ApiException(data['detail'].toString(), statusCode: status);
      }
      if (data['non_field_errors'] is List &&
          (data['non_field_errors'] as List).isNotEmpty) {
        return ApiException(
          (data['non_field_errors'] as List).first.toString(),
          statusCode: status,
        );
      }
      // Collect first DRF field validation error
      for (final entry in data.entries) {
        final v = entry.value;
        if (v is List && v.isNotEmpty) {
          return ApiException(
            '${entry.key}: ${v.first}',
            statusCode: status,
          );
        }
        if (v is String && v.isNotEmpty) {
          return ApiException('${entry.key}: $v', statusCode: status);
        }
      }
    } else if (data is String && data.isNotEmpty && data.length < 200) {
      return ApiException(data, statusCode: status);
    }

    switch (status) {
      case 401:
        return const ApiException(
          'Session expired. Please sign in again.',
          statusCode: 401,
        );
      case 403:
        return const ApiException(
          'You do not have permission for this action.',
          statusCode: 403,
        );
      case 404:
        return const ApiException('Requested item was not found.',
            statusCode: 404);
      case 500:
        return const ApiException('Server error. Please try again shortly.',
            statusCode: 500);
      default:
        return ApiException(
          error.message ?? 'Something went wrong. Please try again.',
          statusCode: status,
        );
    }
  }

  @override
  String toString() => message;
}
