import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/enums/domain_enums.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/common_widgets.dart';
import '../cart/cart_provider.dart';
import 'orders_provider.dart';

class OrderDetailScreen extends ConsumerWidget {
  const OrderDetailScreen({super.key, required this.orderNumber});
  final String orderNumber;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(orderDetailProvider(orderNumber));
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: Text(orderNumber)),
      body: detailAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(orderDetailProvider(orderNumber)),
        ),
        data: (data) {
          final status = (data['status'] ?? 'PLACED').toString();
          final otp = (data['delivery_otp'] ?? '').toString();
          final items = (data['items'] as List? ?? const [])
              .whereType<Map<String, dynamic>>()
              .toList();
          final timeline = (data['timeline'] as List? ?? const [])
              .whereType<Map<String, dynamic>>()
              .toList();
          final driver = data['assigned_driver'] as Map<String, dynamic>?;

          return RefreshIndicator(
            onRefresh: () async =>
                ref.invalidate(orderDetailProvider(orderNumber)),
            child: ListView(
              padding: EdgeInsets.all(hPad),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                'Order Status',
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w800),
                              ),
                            ),
                            StatusChip(status: status),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Payment: ${data['payment_method']} (${data['payment_status']})',
                        ),
                        Text(
                          'Total: ${formatInr(parseDouble(data['total_amount']), showDecimals: true)}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                // Customer Delivery OTP Card
                if (otp.isNotEmpty && status != OrderStatuses.delivered && status != OrderStatuses.cancelled) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: const Color(0xFFECFDF5),
                      border: Border.all(color: const Color(0xFF10B981)),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.verified_user_rounded,
                            color: Color(0xFF047857), size: 32),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Delivery OTP',
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF065F46),
                                ),
                              ),
                              const Text(
                                'Share this 4-digit OTP with your delivery partner',
                                style: TextStyle(fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          otp,
                          style: const TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 4,
                            color: Color(0xFF065F46),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                if (driver != null) ...[
                  const SizedBox(height: 12),
                  Card(
                    child: ListTile(
                      leading: const CircleAvatar(
                        child: Icon(Icons.delivery_dining_rounded),
                      ),
                      title: Text(driver['name']?.toString() ?? 'Driver'),
                      subtitle: Text(
                        '${driver['vehicle'] ?? ''} • ${driver['phone'] ?? ''}',
                      ),
                    ),
                  ),
                ],

                const SizedBox(height: 16),
                Text(
                  'Items (${items.length})',
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                Card(
                  child: Column(
                    children: [
                      for (final item in items)
                        ListTile(
                          title: Text(
                            '${item['product_name']} ${item['variant_name'] ?? ''}'
                                .trim(),
                          ),
                          subtitle: Text(
                            'Qty: ${item['quantity']} × ${formatInr(parseDouble(item['unit_price']))}',
                          ),
                          trailing: Text(
                            formatInr(parseDouble(item['total_price'])),
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                        ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),
                Text(
                  'Timeline',
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                Card(
                  child: Column(
                    children: [
                      for (final step in timeline)
                        ListTile(
                          dense: true,
                          leading: const Icon(
                            Icons.check_circle_outline,
                            size: 20,
                          ),
                          title: Text(OrderStatuses.label(
                              (step['status'] ?? '').toString())),
                          subtitle: Text((step['notes'] ?? '').toString()),
                        ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        icon: const Icon(Icons.replay_rounded),
                        label: const Text('Reorder'),
                        onPressed: () async {
                          try {
                            final res = await ref
                                .read(dioProvider)
                                .post(ApiEndpoints.orderReorder(orderNumber));
                            await ref.read(cartProvider.notifier).loadCart();
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    (res.data['message'] ?? 'Reordered!')
                                        .toString(),
                                  ),
                                ),
                              );
                              context.go('/cart');
                            }
                          } on DioException catch (e) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content:
                                      Text(ApiException.fromDio(e).message),
                                ),
                              );
                            }
                          }
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        icon: const Icon(Icons.receipt_long_outlined),
                        label: const Text('Invoice'),
                        onPressed: () => _showInvoice(context, ref),
                      ),
                    ),
                  ],
                ),
                if (OrderStatuses.canCancel(status)) ...[
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Theme.of(context).colorScheme.error,
                    ),
                    icon: const Icon(Icons.cancel_outlined),
                    label: const Text('Cancel Order'),
                    onPressed: () async {
                      try {
                        await ref.read(dioProvider).post(
                          ApiEndpoints.orderCancel(orderNumber),
                          data: {'reason': 'Cancelled by customer'},
                        );
                        ref.invalidate(orderDetailProvider(orderNumber));
                        ref.invalidate(ordersListProvider);
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Order cancelled.')),
                          );
                        }
                      } on DioException catch (e) {
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                                content: Text(ApiException.fromDio(e).message)),
                          );
                        }
                      }
                    },
                  ),
                ],
                const SizedBox(height: 24),
              ],
            ),
          );
        },
      ),
    );
  }

  Future<void> _showInvoice(BuildContext context, WidgetRef ref) async {
    try {
      final inv = await ref.read(orderInvoiceProvider(orderNumber).future);
      if (!context.mounted) return;
      final store = inv['store'] as Map<String, dynamic>? ?? const {};
      showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text('Invoice ${inv['invoice_number'] ?? orderNumber}'),
          content: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  store['name']?.toString() ?? 'Kovai Fresh',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                Text('GSTIN: ${store['gstin'] ?? ''}'),
                Text('FSSAI: ${store['fssai'] ?? ''}'),
                const Divider(),
                Text('Subtotal: ${formatInr(parseDouble(inv['subtotal']))}'),
                Text(
                    'Delivery: ${formatInr(parseDouble(inv['delivery_fee']))}'),
                Text('Tax: ${formatInr(parseDouble(inv['tax_amount']), showDecimals: true)}'),
                Text(
                    'Discount: -${formatInr(parseDouble(inv['discount_amount']))}'),
                const SizedBox(height: 4),
                Text(
                  'Total: ${formatInr(parseDouble(inv['total_amount']), showDecimals: true)}',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Close'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Invoice error: $e')));
      }
    }
  }
}
