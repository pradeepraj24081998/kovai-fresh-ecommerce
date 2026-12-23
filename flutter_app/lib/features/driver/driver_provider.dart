import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/dio_client.dart';
import '../auth/auth_provider.dart';
import '../models/app_models.dart';

final driverAssignmentsProvider =
    FutureProvider.autoDispose<List<DeliveryAssignmentModel>>((ref) async {
  final isAuthed = ref.watch(authProvider.select((s) => s.isAuthenticated));
  if (!isAuthed) return const [];
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.deliveryAssignments);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(DeliveryAssignmentModel.fromJson)
      .toList();
});
