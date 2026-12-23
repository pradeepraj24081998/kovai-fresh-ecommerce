import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/common_widgets.dart';
import '../auth/auth_provider.dart';
import 'orders_provider.dart';

class OrdersScreen extends ConsumerWidget {
  const OrdersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isAuthed = ref.watch(authProvider.select((s) => s.isAuthenticated));
    if (!isAuthed) {
      return Scaffold(
        appBar: AppBar(title: const Text('My Orders')),
        body: EmptyStateView(
          icon: Icons.receipt_long_outlined,
          title: 'Sign in to view orders',
          subtitle: 'Track deliveries, see your Delivery OTP & download invoices.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    final ordersAsync = ref.watch(ordersListProvider);
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: const Text('My Orders')),
      body: ordersAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(ordersListProvider),
        ),
        data: (orders) => orders.isEmpty
            ? EmptyStateView(
                icon: Icons.inventory_2_outlined,
                title: 'No orders yet',
                subtitle: 'Place your first fresh grocery order today!',
                actionLabel: 'Start Shopping',
                onAction: () => context.go('/'),
              )
            : RefreshIndicator(
                onRefresh: () async => ref.invalidate(ordersListProvider),
                child: ListView.separated(
                  padding: EdgeInsets.all(hPad),
                  itemCount: orders.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (_, i) {
                    final o = orders[i];
                    return Card(
                      child: InkWell(
                        borderRadius: BorderRadius.circular(14),
                        onTap: () => context.push('/orders/${o.orderNumber}'),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      o.orderNumber,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 15,
                                      ),
                                    ),
                                  ),
                                  StatusChip(status: o.status),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                '${o.itemCount} items • ${o.slotName} (${o.deliveryDate})',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Text(
                                    formatInr(o.totalAmount, showDecimals: true),
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 16,
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  StatusChip(status: o.paymentStatus),
                                  const Spacer(),
                                  const Icon(Icons.chevron_right),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
      ),
    );
  }
}
