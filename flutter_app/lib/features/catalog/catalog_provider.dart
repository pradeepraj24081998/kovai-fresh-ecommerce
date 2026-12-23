import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/dio_client.dart';
import '../models/app_models.dart';

final categoryTreeProvider = FutureProvider<List<CategoryModel>>((ref) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.categoryTree);
  final list = res.data as List? ?? const [];
  return list
      .whereType<Map<String, dynamic>>()
      .map(CategoryModel.fromJson)
      .toList();
});

final homeCurationsProvider =
    FutureProvider<Map<String, List<ProductModel>>>((ref) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.homeCurations);
  final map = res.data as Map<String, dynamic>? ?? const {};
  final result = <String, List<ProductModel>>{};
  for (final entry in map.entries) {
    final items = (entry.value as List? ?? const [])
        .whereType<Map<String, dynamic>>()
        .map(ProductModel.fromJson)
        .toList();
    result[entry.key] = items;
  }
  return result;
});

class ProductQuery {
  const ProductQuery({
    this.categorySlug,
    this.search,
    this.ordering,
    this.inStockOnly = false,
  });

  final String? categorySlug;
  final String? search;
  final String? ordering;
  final bool inStockOnly;

  @override
  bool operator ==(Object other) =>
      other is ProductQuery &&
      other.categorySlug == categorySlug &&
      other.search == search &&
      other.ordering == ordering &&
      other.inStockOnly == inStockOnly;

  @override
  int get hashCode =>
      Object.hash(categorySlug, search, ordering, inStockOnly);
}

final productListProvider =
    FutureProvider.family<List<ProductModel>, ProductQuery>(
        (ref, query) async {
  final dio = ref.read(dioProvider);
  final params = <String, dynamic>{};
  if (query.categorySlug != null && query.categorySlug!.isNotEmpty) {
    params['category__slug'] = query.categorySlug;
  }
  if (query.search != null && query.search!.trim().isNotEmpty) {
    params['search'] = query.search!.trim();
  }
  if (query.ordering != null && query.ordering!.isNotEmpty) {
    params['ordering'] = query.ordering;
  }
  if (query.inStockOnly) {
    params['in_stock'] = 'true';
  }
  final res = await dio.get(ApiEndpoints.products, queryParameters: params);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(ProductModel.fromJson)
      .toList();
});

final productDetailProvider =
    FutureProvider.autoDispose.family<ProductModel, String>((ref, slug) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.productDetail(slug));
  return ProductModel.fromJson(res.data as Map<String, dynamic>);
});

final productRecommendationsProvider = FutureProvider.autoDispose
    .family<List<ProductModel>, String>((ref, slug) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.productRecommendations(slug));
  final list = res.data as List? ?? const [];
  return list
      .whereType<Map<String, dynamic>>()
      .map(ProductModel.fromJson)
      .toList();
});

final productReviewsProvider = FutureProvider.autoDispose
    .family<List<ReviewModel>, String>((ref, productId) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(
    ApiEndpoints.reviews,
    queryParameters: {'product': productId},
  );
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(ReviewModel.fromJson)
      .toList();
});

final couponsProvider = FutureProvider<List<CouponModel>>((ref) async {
  final dio = ref.read(dioProvider);
  final res = await dio.get(ApiEndpoints.coupons);
  final data = res.data;
  final List rawList =
      data is Map<String, dynamic> ? (data['results'] as List? ?? const []) : [];
  return rawList
      .whereType<Map<String, dynamic>>()
      .map(CouponModel.fromJson)
      .toList();
});

Future<Map<String, dynamic>> fetchSearchSuggestions(
  Dio dio,
  String query, {
  CancelToken? cancelToken,
}) async {
  if (query.trim().length < 2) {
    return {'products': const [], 'categories': const []};
  }
  final res = await dio.get(
    ApiEndpoints.productSuggestions,
    queryParameters: {'q': query.trim()},
    cancelToken: cancelToken,
  );
  return res.data as Map<String, dynamic>? ?? const {};
}
