import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/widgets/common_widgets.dart';
import 'customer_provider.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifsAsync = ref.watch(notificationsProvider);
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          TextButton(
            onPressed: () async {
              await ref
                  .read(dioProvider)
                  .post(ApiEndpoints.notificationMarkAllRead);
              ref.invalidate(notificationsProvider);
            },
            child: const Text('Mark all read'),
          ),
        ],
      ),
      body: notifsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(notificationsProvider),
        ),
        data: (items) => items.isEmpty
            ? const EmptyStateView(
                icon: Icons.notifications_none_rounded,
                title: 'All caught up!',
                subtitle: 'Order updates and offers will appear here.',
              )
            : ListView.separated(
                padding: EdgeInsets.all(hPad),
                itemCount: items.length,
                separatorBuilder: (_, _) => const SizedBox(height: 8),
                itemBuilder: (_, i) {
                  final n = items[i];
                  return Card(
                    child: ListTile(
                      leading: Icon(
                        n.isRead
                            ? Icons.notifications_none
                            : Icons.notifications_active,
                        color: n.isRead
                            ? null
                            : Theme.of(context).colorScheme.primary,
                      ),
                      title: Text(
                        n.title,
                        style: TextStyle(
                          fontWeight:
                              n.isRead ? FontWeight.w500 : FontWeight.w800,
                        ),
                      ),
                      subtitle: Text(n.message),
                      onTap: n.isRead
                          ? null
                          : () async {
                              await ref.read(dioProvider).post(
                                    ApiEndpoints.notificationMarkRead(n.id),
                                  );
                              ref.invalidate(notificationsProvider);
                            },
                    ),
                  );
                },
              ),
      ),
    );
  }
}
