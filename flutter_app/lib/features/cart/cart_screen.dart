import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/common_widgets.dart';
import '../auth/auth_provider.dart';
import '../catalog/catalog_provider.dart';
import 'cart_provider.dart';

class CartScreen extends ConsumerStatefulWidget {
  const CartScreen({super.key});

  @override
  ConsumerState<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends ConsumerState<CartScreen> {
  final _couponCtrl = TextEditingController();
  bool _applyingCoupon = false;

  @override
  void dispose() {
    _couponCtrl.dispose();
    super.dispose();
  }

  Future<void> _applyCoupon(String code) async {
    setState(() => _applyingCoupon = true);
    final err = await ref.read(cartProvider.notifier).applyCoupon(code);
    if (!mounted) return;
    setState(() => _applyingCoupon = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          err ?? (code.isEmpty ? 'Coupon removed' : 'Coupon $code applied!'),
        ),
      ),
    );
    if (err == null && code.isNotEmpty) _couponCtrl.clear();
  }

  @override
  Widget build(BuildContext context) {
    final cartState = ref.watch(cartProvider);
    final cart = cartState.cart;
    final store = ref.watch(storeSettingsProvider).value;
    final couponsAsync = ref.watch(couponsProvider);
    final isWide = Responsive.isWide(context);
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: Text('My Cart (${cart.itemCount})')),
      body: cartState.isLoading && cart.items.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : cart.items.isEmpty
              ? EmptyStateView(
                  icon: Icons.shopping_bag_outlined,
                  title: 'Your cart is empty',
                  subtitle: 'Add fresh vegetables, fruits & daily essentials.',
                  actionLabel: 'Browse Products',
                  onAction: () => context.go('/'),
                )
              : Builder(
                  builder: (context) {
                    final itemsList = Column(
                      children: [
                        for (final item in cart.items)
                          Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: Padding(
                              padding: const EdgeInsets.all(10),
                              child: Row(
                                children: [
                                  AppCachedImage(
                                    url: item.product.primaryImage,
                                    width: 68,
                                    height: 68,
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          item.product.name,
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                        Text(
                                          item.variant?.name ??
                                              item.product.weightOrVolume,
                                          style: Theme.of(context)
                                              .textTheme
                                              .bodySmall,
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          formatInr(item.totalPrice),
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w800,
                                            fontSize: 15,
                                          ),
                                        ),
                                        if (!item.isInStock)
                                          Text(
                                            'Insufficient stock',
                                            style: TextStyle(
                                              color: Theme.of(context)
                                                  .colorScheme
                                                  .error,
                                              fontSize: 11,
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      IconButton(
                                        icon: const Icon(
                                            Icons.remove_circle_outline),
                                        onPressed: () => ref
                                            .read(cartProvider.notifier)
                                            .updateQuantity(
                                              item.id,
                                              item.quantity - 1,
                                            ),
                                      ),
                                      Text(
                                        '${item.quantity}',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                      IconButton(
                                        icon: const Icon(
                                            Icons.add_circle_outline),
                                        onPressed: () async {
                                          final err = await ref
                                              .read(cartProvider.notifier)
                                              .updateQuantity(
                                                item.id,
                                                item.quantity + 1,
                                              );
                                          if (err != null && context.mounted) {
                                            ScaffoldMessenger.of(context)
                                                .showSnackBar(
                                              SnackBar(content: Text(err)),
                                            );
                                          }
                                        },
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ),
                      ],
                    );

                    final minOrder = store?.minOrderAmount ?? 99;
                    final meetsMin = cart.subtotal >= minOrder;

                    final summary = Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Text(
                              'Apply Coupon',
                              style: TextStyle(fontWeight: FontWeight.w700),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: _couponCtrl,
                                    textCapitalization:
                                        TextCapitalization.characters,
                                    decoration: const InputDecoration(
                                      hintText: 'e.g. FRESH100',
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                SizedBox(
                                  width: 88,
                                  child: FilledButton(
                                    onPressed: _applyingCoupon
                                        ? null
                                        : () => _applyCoupon(_couponCtrl.text),
                                    child: const Text('Apply'),
                                  ),
                                ),
                              ],
                            ),
                            if (cart.coupon != null) ...[
                              const SizedBox(height: 8),
                              InputChip(
                                label: Text('${cart.coupon!.code} applied'),
                                onDeleted: () => _applyCoupon(''),
                              ),
                            ],
                            couponsAsync.when(
                              loading: () => const SizedBox.shrink(),
                              error: (_, _) => const SizedBox.shrink(),
                              data: (coupons) => coupons.isEmpty
                                  ? const SizedBox.shrink()
                                  : Padding(
                                      padding: const EdgeInsets.only(top: 10),
                                      child: Wrap(
                                        spacing: 6,
                                        runSpacing: 6,
                                        children: [
                                          for (final c in coupons.take(4))
                                            ActionChip(
                                              label: Text(c.code),
                                              onPressed: () =>
                                                  _applyCoupon(c.code),
                                            ),
                                        ],
                                      ),
                                    ),
                            ),
                            const Divider(height: 24),
                            _BillRow('Subtotal', formatInr(cart.subtotal)),
                            _BillRow(
                              'Delivery Fee',
                              cart.deliveryFee == 0
                                  ? 'FREE'
                                  : formatInr(cart.deliveryFee),
                            ),
                            if (cart.discountAmount > 0)
                              _BillRow(
                                'Coupon Discount',
                                '- ${formatInr(cart.discountAmount)}',
                                highlight: true,
                              ),
                            _BillRow(
                              'GST (incl.)',
                              formatInr(cart.taxAmount, showDecimals: true),
                            ),
                            const Divider(height: 20),
                            _BillRow(
                              'Grand Total',
                              formatInr(cart.grandTotal, showDecimals: true),
                              bold: true,
                            ),
                            if (!meetsMin) ...[
                              const SizedBox(height: 8),
                              Text(
                                'Add ${formatInr(minOrder - cart.subtotal)} more to meet minimum order (${formatInr(minOrder)}).',
                                style: TextStyle(
                                  color: Theme.of(context).colorScheme.error,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                            const SizedBox(height: 16),
                            FilledButton(
                              onPressed: !meetsMin
                                  ? null
                                  : () {
                                      if (!ref
                                          .read(authProvider)
                                          .isAuthenticated) {
                                        context.push('/login');
                                        return;
                                      }
                                      context.push('/checkout');
                                    },
                              child: const Text('Proceed to Checkout'),
                            ),
                          ],
                        ),
                      ),
                    );

                    return RefreshIndicator(
                      onRefresh: () =>
                          ref.read(cartProvider.notifier).loadCart(),
                      child: ListView(
                        padding: EdgeInsets.all(hPad),
                        children: [
                          if (isWide)
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(flex: 3, child: itemsList),
                                const SizedBox(width: 20),
                                Expanded(flex: 2, child: summary),
                              ],
                            )
                          else ...[
                            itemsList,
                            const SizedBox(height: 8),
                            summary,
                          ],
                        ],
                      ),
                    );
                  },
                ),
    );
  }
}

class _BillRow extends StatelessWidget {
  const _BillRow(this.label, this.value,
      {this.bold = false, this.highlight = false});

  final String label;
  final String value;
  final bool bold;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontWeight: bold ? FontWeight.w800 : FontWeight.w500,
      fontSize: bold ? 16 : 14,
      color: highlight ? Theme.of(context).colorScheme.primary : null,
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Expanded(child: Text(label, style: style)),
          Text(value, style: style),
        ],
      ),
    );
  }
}
