import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/dio_client.dart';
import '../auth/auth_provider.dart';
import '../models/app_models.dart';

final addressesProvider = FutureProvider<List<AddressModel>>((ref) async {
  final isAuthed = ref.watch(authProvider.select((s) => s.isAuthenticated));
  if (!isAuthed) return const [];
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.addresses);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(AddressModel.fromJson)
      .toList();
});

final availableSlotsProvider = FutureProvider.autoDispose
    .family<List<DeliverySlotModel>, String>((ref, apiDate) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(
    ApiEndpoints.availableSlotsForDate,
    queryParameters: {'date': apiDate},
  );
  final list = res.data as List? ?? const [];
  return list
      .whereType<Map<String, dynamic>>()
      .map(DeliverySlotModel.fromJson)
      .toList();
});

final customerProfileMeProvider =
    FutureProvider.autoDispose<Map<String, dynamic>>((ref) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.customerProfileMe);
  return res.data as Map<String, dynamic>;
});

final loyaltyHistoryProvider =
    FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.loyaltyHistory);
  return (res.data as List? ?? const []).whereType<Map<String, dynamic>>().toList();
});

final notificationsProvider =
    FutureProvider.autoDispose<List<NotificationModel>>((ref) async {
  final isAuthed = ref.watch(authProvider.select((s) => s.isAuthenticated));
  if (!isAuthed) return const [];
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.notifications);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(NotificationModel.fromJson)
      .toList();
});

final supportTicketsProvider =
    FutureProvider.autoDispose<List<SupportTicketModel>>((ref) async {
  final isAuthed = ref.watch(authProvider.select((s) => s.isAuthenticated));
  if (!isAuthed) return const [];
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.supportTickets);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(SupportTicketModel.fromJson)
      .toList();
});
