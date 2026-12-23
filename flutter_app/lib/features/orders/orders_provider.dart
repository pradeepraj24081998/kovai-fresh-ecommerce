import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/dio_client.dart';
import '../auth/auth_provider.dart';
import '../models/app_models.dart';

final ordersListProvider =
    FutureProvider.autoDispose<List<OrderSummaryModel>>((ref) async {
  final isAuthed = ref.watch(authProvider.select((s) => s.isAuthenticated));
  if (!isAuthed) return const [];
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.orders);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(OrderSummaryModel.fromJson)
      .toList();
});

final orderDetailProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, orderNumber) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.orderDetail(orderNumber));
  return res.data as Map<String, dynamic>;
});

final orderInvoiceProvider = FutureProvider.autoDispose
    .family<Map<String, dynamic>, String>((ref, orderNumber) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.orderInvoice(orderNumber));
  return res.data as Map<String, dynamic>;
});
