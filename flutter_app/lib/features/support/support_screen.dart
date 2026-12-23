import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/enums/domain_enums.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/widgets/common_widgets.dart';
import '../customers/customer_provider.dart';

class SupportScreen extends ConsumerWidget {
  const SupportScreen({super.key});

  Future<void> _createTicket(BuildContext context, WidgetRef ref) async {
    String category = TicketCategories.all.first.key;
    final subjectCtrl = TextEditingController();

    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            20,
            20,
            MediaQuery.viewInsetsOf(ctx).bottom + 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'New Support Ticket',
                style: Theme.of(ctx)
                    .textTheme
                    .titleMedium
                    ?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: category,
                decoration: const InputDecoration(labelText: 'Category'),
                items: [
                  for (final entry in TicketCategories.all)
                    DropdownMenuItem(
                        value: entry.key, child: Text(entry.value)),
                ],
                onChanged: (v) {
                  if (v != null) setModalState(() => category = v);
                },
              ),
              const SizedBox(height: 10),
              TextField(
                controller: subjectCtrl,
                decoration: const InputDecoration(
                  labelText: 'Subject',
                  hintText: 'Describe your issue briefly',
                ),
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: () async {
                  if (subjectCtrl.text.trim().isEmpty) return;
                  try {
                    await ref.read(dioProvider).post(
                      ApiEndpoints.supportTickets,
                      data: {
                        'category': category,
                        'subject': subjectCtrl.text.trim(),
                      },
                    );
                    if (ctx.mounted) Navigator.pop(ctx, true);
                  } on DioException catch (e) {
                    if (ctx.mounted) {
                      ScaffoldMessenger.of(ctx).showSnackBar(
                        SnackBar(
                            content: Text(ApiException.fromDio(e).message)),
                      );
                    }
                  }
                },
                child: const Text('Submit Ticket'),
              ),
            ],
          ),
        ),
      ),
    );

    if (created == true) {
      ref.invalidate(supportTicketsProvider);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ticketsAsync = ref.watch(supportTicketsProvider);
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Support Tickets')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _createTicket(context, ref),
        icon: const Icon(Icons.add),
        label: const Text('New Ticket'),
      ),
      body: ticketsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(supportTicketsProvider),
        ),
        data: (tickets) => tickets.isEmpty
            ? const EmptyStateView(
                icon: Icons.support_agent_rounded,
                title: 'No support tickets',
                subtitle: 'Need help with an order? Tap New Ticket below.',
              )
            : ListView.separated(
                padding: EdgeInsets.all(hPad),
                itemCount: tickets.length,
                separatorBuilder: (_, _) => const SizedBox(height: 10),
                itemBuilder: (_, i) {
                  final t = tickets[i];
                  return Card(
                    child: ExpansionTile(
                      title: Text(
                        t.subject,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text('#${t.ticketNumber} • ${t.category}'),
                      trailing: StatusChip(status: t.status),
                      children: [
                        for (final m in t.messages)
                          ListTile(
                            dense: true,
                            leading: Icon(
                              m['is_staff_reply'] == true
                                  ? Icons.support_agent
                                  : Icons.person,
                              size: 18,
                            ),
                            title: Text((m['message'] ?? '').toString()),
                            subtitle:
                                Text((m['sender_name'] ?? '').toString()),
                          ),
                        Padding(
                          padding: const EdgeInsets.all(12),
                          child: OutlinedButton(
                            onPressed: () async {
                              final replyCtrl = TextEditingController();
                              final sent = await showDialog<bool>(
                                context: context,
                                builder: (ctx) => AlertDialog(
                                  title: const Text('Reply to Ticket'),
                                  content: TextField(
                                    controller: replyCtrl,
                                    maxLines: 3,
                                    decoration: const InputDecoration(
                                      hintText: 'Write your message...',
                                    ),
                                  ),
                                  actions: [
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(ctx, false),
                                      child: const Text('Cancel'),
                                    ),
                                    FilledButton(
                                      onPressed: () async {
                                        if (replyCtrl.text.trim().isEmpty) {
                                          return;
                                        }
                                        await ref.read(dioProvider).post(
                                          ApiEndpoints.supportTicketReply(t.id),
                                          data: {
                                            'message': replyCtrl.text.trim(),
                                          },
                                        );
                                        if (ctx.mounted) {
                                          Navigator.pop(ctx, true);
                                        }
                                      },
                                      child: const Text('Send'),
                                    ),
                                  ],
                                ),
                              );
                              if (sent == true) {
                                ref.invalidate(supportTicketsProvider);
                              }
                            },
                            child: const Text('Add Reply'),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
      ),
    );
  }
}
