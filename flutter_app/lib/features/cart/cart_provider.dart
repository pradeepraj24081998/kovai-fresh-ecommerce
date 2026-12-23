import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../auth/auth_provider.dart';
import '../models/app_models.dart';

class CartState {
  const CartState({
    this.cart = CartModel.empty,
    this.isLoading = false,
    this.error,
  });

  final CartModel cart;
  final bool isLoading;
  final String? error;
}

class CartNotifier extends Notifier<CartState> {
  @override
  CartState build() {
    // Re-fetch & auto-merge guest cart when auth user changes
    ref.watch(authProvider.select((s) => s.user?.id));
    Future.microtask(loadCart);
    return const CartState();
  }

  Future<String> _sessionKey() =>
      ref.read(secureStorageProvider).getOrCreateSessionKey();

  Future<void> loadCart() async {
    state = CartState(cart: state.cart, isLoading: true);
    try {
      final dio = ref.read(dioProvider);
      final sk = await _sessionKey();
      // Backend reads session_key from QUERY PARAM on GET /cart/
      final res = await dio.get(
        ApiEndpoints.cart,
        queryParameters: {'session_key': sk},
      );
      state = CartState(
        cart: CartModel.fromJson(res.data as Map<String, dynamic>),
      );
    } on DioException catch (e) {
      state = CartState(
        cart: state.cart,
        error: ApiException.fromDio(e).message,
      );
    }
  }

  Future<String?> addToCart({
    required String productId,
    String? variantId,
    int quantity = 1,
  }) async {
    try {
      final dio = ref.read(dioProvider);
      final sk = await _sessionKey();
      // Backend reads session_key from JSON BODY on POST /cart/add/
      final res = await dio.post(
        ApiEndpoints.cartAdd,
        data: {
          'product_id': productId,
          'variant_id': variantId,
          'quantity': quantity,
          'session_key': sk,
        },
      );
      state = CartState(
        cart: CartModel.fromJson(res.data as Map<String, dynamic>),
      );
      return null;
    } on DioException catch (e) {
      return ApiException.fromDio(e).message;
    }
  }

  Future<String?> updateQuantity(String itemId, int quantity) async {
    try {
      final dio = ref.read(dioProvider);
      final sk = await _sessionKey();
      // Backend reads session_key from QUERY PARAM on PATCH /cart/items/{id}/
      final res = await dio.patch(
        ApiEndpoints.cartItem(itemId),
        queryParameters: {'session_key': sk},
        data: {'quantity': quantity},
      );
      state = CartState(
        cart: CartModel.fromJson(res.data as Map<String, dynamic>),
      );
      return null;
    } on DioException catch (e) {
      return ApiException.fromDio(e).message;
    }
  }

  Future<String?> removeItem(String itemId) async {
    try {
      final dio = ref.read(dioProvider);
      final sk = await _sessionKey();
      final res = await dio.delete(
        ApiEndpoints.cartItem(itemId),
        queryParameters: {'session_key': sk},
      );
      state = CartState(
        cart: CartModel.fromJson(res.data as Map<String, dynamic>),
      );
      return null;
    } on DioException catch (e) {
      return ApiException.fromDio(e).message;
    }
  }

  Future<String?> applyCoupon(String code) async {
    try {
      final dio = ref.read(dioProvider);
      final sk = await _sessionKey();
      // Backend reads session_key from JSON BODY on POST /cart/apply-coupon/
      final res = await dio.post(
        ApiEndpoints.cartApplyCoupon,
        data: {'code': code.trim().toUpperCase(), 'session_key': sk},
      );
      state = CartState(
        cart: CartModel.fromJson(res.data as Map<String, dynamic>),
      );
      return null;
    } on DioException catch (e) {
      return ApiException.fromDio(e).message;
    }
  }
}

final cartProvider = NotifierProvider<CartNotifier, CartState>(CartNotifier.new);
