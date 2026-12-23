import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/enums/domain_enums.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/common_widgets.dart';
import '../models/app_models.dart';
import 'driver_provider.dart';

class DriverScreen extends ConsumerWidget {
  const DriverScreen({super.key});

  Future<void> _updateStatus(
    BuildContext context,
    WidgetRef ref,
    String id,
    String status,
  ) async {
    try {
      await ref.read(dioProvider).post(
        ApiEndpoints.deliveryAssignmentStatus(id),
        data: {'status': status},
      );
      ref.invalidate(driverAssignmentsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Status updated to $status')),
        );
      }
    } on DioException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(ApiException.fromDio(e).message)),
        );
      }
    }
  }

  Future<void> _verifyOtpDialog(
    BuildContext context,
    WidgetRef ref,
    DeliveryAssignmentModel a,
  ) async {
    final completed = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => _VerifyOtpDialog(assignment: a),
    );

    if (completed == true) {
      ref.invalidate(driverAssignmentsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Delivery verified & completed!'),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final assignmentsAsync = ref.watch(driverAssignmentsProvider);
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Delivery Partner')),
      body: assignmentsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(driverAssignmentsProvider),
        ),
        data: (list) => list.isEmpty
            ? const EmptyStateView(
                icon: Icons.delivery_dining_rounded,
                title: 'No assigned deliveries',
                subtitle: 'New delivery assignments will appear here.',
              )
            : RefreshIndicator(
                onRefresh: () async =>
                    ref.invalidate(driverAssignmentsProvider),
                child: ListView.separated(
                  padding: EdgeInsets.all(hPad),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (_, i) {
                    final a = list[i];
                    final isDone =
                        a.status == DeliveryAssignmentStatuses.delivered;
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    a.orderNumber,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15,
                                    ),
                                  ),
                                ),
                                StatusChip(status: a.status),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              a.recipientName,
                              style:
                                  const TextStyle(fontWeight: FontWeight.w700),
                            ),
                            Text(a.addressLine),
                            const SizedBox(height: 6),
                            Text(
                              '${a.paymentMethod} • ${formatInr(a.orderTotal, showDecimals: true)}',
                              style:
                                  const TextStyle(fontWeight: FontWeight.w700),
                            ),
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                if (a.phone.isNotEmpty)
                                  OutlinedButton.icon(
                                    icon: const Icon(Icons.call, size: 18),
                                    label: const Text('Call'),
                                    onPressed: () => launchUrl(
                                      Uri(scheme: 'tel', path: a.phone),
                                    ),
                                  ),
                                OutlinedButton.icon(
                                  icon: const Icon(Icons.map_outlined, size: 18),
                                  label: const Text('Navigate'),
                                  onPressed: () => launchUrl(
                                    Uri.parse(
                                      'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(a.addressLine)}',
                                    ),
                                    mode: LaunchMode.externalApplication,
                                  ),
                                ),
                                if (!isDone &&
                                    a.status ==
                                        DeliveryAssignmentStatuses.assigned)
                                  FilledButton(
                                    onPressed: () => _updateStatus(
                                      context,
                                      ref,
                                      a.id,
                                      DeliveryAssignmentStatuses.accepted,
                                    ),
                                    child: const Text('Accept'),
                                  ),
                                if (!isDone &&
                                    a.status ==
                                        DeliveryAssignmentStatuses.accepted)
                                  FilledButton(
                                    onPressed: () => _updateStatus(
                                      context,
                                      ref,
                                      a.id,
                                      DeliveryAssignmentStatuses.pickedUp,
                                    ),
                                    child: const Text('Picked Up'),
                                  ),
                                if (!isDone &&
                                    a.status ==
                                        DeliveryAssignmentStatuses.pickedUp)
                                  FilledButton(
                                    onPressed: () => _updateStatus(
                                      context,
                                      ref,
                                      a.id,
                                      DeliveryAssignmentStatuses.outForDelivery,
                                    ),
                                    child: const Text('Start Delivery'),
                                  ),
                                if (!isDone)
                                  FilledButton.icon(
                                    icon: const Icon(Icons.pin_rounded),
                                    label: const Text('Verify OTP'),
                                    onPressed: () =>
                                        _verifyOtpDialog(context, ref, a),
                                  ),
                              ],
                            ),
                          ],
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

class _VerifyOtpDialog extends ConsumerStatefulWidget {
  const _VerifyOtpDialog({required this.assignment});
  final DeliveryAssignmentModel assignment;

  @override
  ConsumerState<_VerifyOtpDialog> createState() => _VerifyOtpDialogState();
}

class _VerifyOtpDialogState extends ConsumerState<_VerifyOtpDialog> {
  late final TextEditingController _otpCtrl;
  late final TextEditingController _codCtrl;
  String? _errorText;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _otpCtrl = TextEditingController();
    _codCtrl = TextEditingController(
      text: widget.assignment.paymentMethod == PaymentMethods.cod
          ? widget.assignment.orderTotal.toStringAsFixed(2)
          : '0.00',
    );
  }

  @override
  void dispose() {
    _otpCtrl.dispose();
    _codCtrl.dispose();
    super.dispose();
  }

  String _cleanError(String raw) {
    var msg = raw.trim();
    if (msg.startsWith("['") && msg.endsWith("']")) {
      msg = msg.substring(2, msg.length - 2);
    } else if (msg.startsWith('["') && msg.endsWith('"]')) {
      msg = msg.substring(2, msg.length - 2);
    }
    return msg;
  }

  Future<void> _submit() async {
    final otp = _otpCtrl.text.trim();
    if (otp.length != 4) {
      setState(() => _errorText = 'Please enter the 4-digit OTP.');
      return;
    }
    final codAmount = parseDouble(_codCtrl.text);
    if (widget.assignment.paymentMethod == PaymentMethods.cod &&
        codAmount < 0) {
      setState(() => _errorText = 'Enter a valid COD amount collected.');
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });

    try {
      await ref.read(dioProvider).post(
        ApiEndpoints.deliveryAssignmentVerifyOtp(widget.assignment.id),
        data: {
          'otp': otp,
          'cod_collected': codAmount.toStringAsFixed(2),
        },
      );
      if (mounted) Navigator.of(context).pop(true);
    } on DioException catch (e) {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
          _errorText = _cleanError(ApiException.fromDio(e).message);
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
          _errorText = _cleanError(e.toString());
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final a = widget.assignment;
    final theme = Theme.of(context);

    return AlertDialog(
      title: Text('Complete Delivery\n${a.orderNumber}'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Ask customer for their 4-digit Delivery OTP:'),
            const SizedBox(height: 16),
            TextField(
              controller: _otpCtrl,
              keyboardType: TextInputType.number,
              textAlign: TextAlign.center,
              autofocus: true,
              maxLength: 4,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              style: const TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.w800,
                letterSpacing: 14,
              ),
              decoration: InputDecoration(
                counterText: '',
                hintText: '••••',
                hintStyle: TextStyle(
                  fontSize: 28,
                  letterSpacing: 14,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.25),
                ),
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 14,
                ),
              ),
              onChanged: (_) {
                if (_errorText != null) setState(() => _errorText = null);
              },
            ),
            if (a.paymentMethod == PaymentMethods.cod) ...[
              const SizedBox(height: 16),
              TextField(
                controller: _codCtrl,
                keyboardType:
                    const TextInputType.numberWithOptions(decimal: true),
                onChanged: (_) {
                  if (_errorText != null) setState(() => _errorText = null);
                },
                decoration: const InputDecoration(
                  labelText: 'COD Cash Collected (₹)',
                ),
              ),
            ],
            if (_errorText != null) ...[
              const SizedBox(height: 14),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: theme.colorScheme.errorContainer,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.error_outline_rounded,
                      size: 18,
                      color: theme.colorScheme.onErrorContainer,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _errorText!,
                        style: TextStyle(
                          color: theme.colorScheme.onErrorContainer,
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed:
              _isSubmitting ? null : () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: _isSubmitting ? null : _submit,
          child: _isSubmitting
              ? const SizedBox(
                  height: 18,
                  width: 18,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                )
              : const Text('Verify & Complete'),
        ),
      ],
    );
  }
}
