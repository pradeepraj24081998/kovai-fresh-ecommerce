import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';
import '../../core/enums/domain_enums.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../cart/cart_provider.dart';
import '../customers/customer_provider.dart';
import '../models/app_models.dart';
import '../orders/orders_provider.dart';

class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  String? _selectedAddressId;
  DateTime _selectedDate = DateTime.now();
  String? _selectedSlotId;
  String _paymentMethod = PaymentMethods.cod;
  final _instructionsCtrl = TextEditingController();
  bool _placingOrder = false;

  @override
  void dispose() {
    _instructionsCtrl.dispose();
    super.dispose();
  }

  Future<void> _showAddAddressSheet() async {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final flatCtrl = TextEditingController();
    final roadCtrl = TextEditingController();
    final cityCtrl = TextEditingController(text: 'Coimbatore');
    final pinCtrl = TextEditingController(text: '641004');
    final formKey = GlobalKey<FormState>();

    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          MediaQuery.viewInsetsOf(ctx).bottom + 20,
        ),
        child: SingleChildScrollView(
          child: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Add Delivery Address',
                  style: Theme.of(ctx)
                      .textTheme
                      .titleMedium
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Recipient Name'),
                  validator: (v) =>
                      (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'Phone Number'),
                  validator: (v) =>
                      (v == null || v.trim().length < 10) ? 'Invalid' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: flatCtrl,
                  decoration: const InputDecoration(labelText: 'House / Flat No'),
                  validator: (v) =>
                      (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: roadCtrl,
                  decoration:
                      const InputDecoration(labelText: 'Street / Apartment'),
                  validator: (v) =>
                      (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextFormField(
                        controller: cityCtrl,
                        decoration: const InputDecoration(labelText: 'City'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextFormField(
                        controller: pinCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Pincode'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: () async {
                    if (!formKey.currentState!.validate()) return;
                    try {
                      await ref.read(dioProvider).post(
                        ApiEndpoints.addresses,
                        data: {
                          'type': 'HOME',
                          'is_default': true,
                          'recipient_name': nameCtrl.text.trim(),
                          'phone': phoneCtrl.text.trim(),
                          'house_flat_no': flatCtrl.text.trim(),
                          'apartment_road': roadCtrl.text.trim(),
                          'landmark': '',
                          'city': cityCtrl.text.trim(),
                          'state': 'Tamil Nadu',
                          'pincode': pinCtrl.text.trim(),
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
                  child: const Text('Save Address'),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    if (saved == true) {
      ref.invalidate(addressesProvider);
    }
  }

  Future<void> _placeOrder() async {
    final cart = ref.read(cartProvider).cart;
    if (cart.id.isEmpty || cart.items.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your cart is empty.')),
      );
      return;
    }
    if (_selectedAddressId == null || _selectedSlotId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please select a delivery address and time slot.'),
        ),
      );
      return;
    }

    setState(() => _placingOrder = true);
    try {
      final dio = ref.read(dioProvider);
      // Ensure CustomerProfile exists (Section 6 quirk)
      await dio.get(ApiEndpoints.customerProfileMe);

      final orderRes = await dio.post(
        ApiEndpoints.orders,
        data: {
          'cart_id': cart.id,
          'address_id': _selectedAddressId,
          'slot_id': _selectedSlotId,
          'delivery_date': formatApiDate(_selectedDate),
          'payment_method': _paymentMethod,
          'special_instructions': _instructionsCtrl.text.trim(),
        },
      );
      final orderData = orderRes.data as Map<String, dynamic>;
      final orderId = orderData['id'].toString();
      final orderNumber = orderData['order_number'].toString();

      // For Razorpay mock/online methods, create & verify payment order using UUID `order_id`
      if (_paymentMethod.startsWith('RAZORPAY')) {
        final payRes = await dio.post(
          ApiEndpoints.paymentCreateOrder,
          data: {
            'order_id': orderId,
            'idempotency_key': const Uuid().v4(),
          },
        );
        final payInfo = payRes.data as Map<String, dynamic>;
        final isMock = parseBool(payInfo['is_mock'], true);
        if (isMock) {
          await dio.post(
            ApiEndpoints.paymentVerify,
            data: {
              'order_id': orderId,
              'gateway_order_id': payInfo['gateway_order_id'],
              'gateway_payment_id': 'pay_mock_${const Uuid().v4().substring(0, 10)}',
              'gateway_signature': 'verified_test_signature',
            },
          );
        }
      }

      await ref.read(cartProvider.notifier).loadCart();
      ref.invalidate(ordersListProvider);

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Order $orderNumber placed successfully!')),
      );
      context.go('/orders/$orderNumber');
    } on DioException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(ApiException.fromDio(e).message)),
      );
    } finally {
      if (mounted) setState(() => _placingOrder = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cart = ref.watch(cartProvider).cart;
    final addressesAsync = ref.watch(addressesProvider);
    final apiDate = formatApiDate(_selectedDate);
    final slotsAsync = ref.watch(availableSlotsProvider(apiDate));
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Checkout')),
      body: ListView(
        padding: EdgeInsets.all(hPad),
        children: [
          // Address Section
          Row(
            children: [
              Expanded(
                child: Text(
                  '1. Delivery Address',
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              TextButton.icon(
                onPressed: _showAddAddressSheet,
                icon: const Icon(Icons.add),
                label: const Text('Add New'),
              ),
            ],
          ),
          addressesAsync.when(
            loading: () => const LinearProgressIndicator(),
            error: (e, _) => Text('Error: $e'),
            data: (addresses) {
              if (addresses.isEmpty) {
                return Card(
                  child: ListTile(
                    leading: const Icon(Icons.location_off_outlined),
                    title: const Text('No saved address'),
                    trailing: TextButton(
                      onPressed: _showAddAddressSheet,
                      child: const Text('Add'),
                    ),
                  ),
                );
              }
              _selectedAddressId ??= addresses
                  .firstWhere((a) => a.isDefault, orElse: () => addresses.first)
                  .id;
              return RadioGroup<String>(
                groupValue: _selectedAddressId,
                onChanged: (v) => setState(() => _selectedAddressId = v),
                child: Column(
                  children: [
                    for (final a in addresses)
                      Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: RadioListTile<String>(
                          value: a.id,
                          title: Text('${a.recipientName} (${a.type})'),
                          subtitle: Text(a.formattedAddress),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),

          const SizedBox(height: 18),
          Text(
            '2. Delivery Date & Slot',
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              for (int i = 0; i < 4; i++)
                Builder(builder: (_) {
                  final d = DateTime.now().add(Duration(days: i));
                  final selected = formatApiDate(d) == apiDate;
                  final label = i == 0
                      ? 'Today'
                      : i == 1
                          ? 'Tomorrow'
                          : formatDateShort(d);
                  return ChoiceChip(
                    label: Text(label),
                    selected: selected,
                    onSelected: (_) => setState(() {
                      _selectedDate = d;
                      _selectedSlotId = null;
                    }),
                  );
                }),
            ],
          ),
          const SizedBox(height: 10),
          slotsAsync.when(
            loading: () => const LinearProgressIndicator(),
            error: (e, _) => Text('Slots error: $e'),
            data: (slots) {
              if (_selectedSlotId == null) {
                for (final s in slots) {
                  if (s.isAvailable) {
                    _selectedSlotId = s.id;
                    break;
                  }
                }
              }
              return RadioGroup<String>(
                groupValue: _selectedSlotId,
                onChanged: (v) => setState(() => _selectedSlotId = v),
                child: Column(
                  children: [
                    for (final DeliverySlotModel s in slots)
                      Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: RadioListTile<String>(
                          value: s.id,
                          enabled: s.isAvailable,
                          title: Text(s.name),
                          subtitle: Text(
                            s.isAvailable
                                ? '${s.startTime} - ${s.endTime} • ${s.capacity - s.bookedCount} left'
                                : 'Slot full',
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),

          const SizedBox(height: 18),
          Text(
            '3. Payment Method',
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          Card(
            child: RadioGroup<String>(
              groupValue: _paymentMethod,
              onChanged: (v) {
                if (v != null) setState(() => _paymentMethod = v);
              },
              child: const Column(
                children: [
                  RadioListTile<String>(
                    value: PaymentMethods.cod,
                    title: Text('Cash on Delivery (COD)'),
                    subtitle: Text('Pay when your order arrives'),
                  ),
                  Divider(height: 1),
                  RadioListTile<String>(
                    value: PaymentMethods.razorpayUpi,
                    title: Text('UPI / Razorpay'),
                    subtitle: Text('Google Pay, PhonePe, Paytm (Test mode ready)'),
                  ),
                  Divider(height: 1),
                  RadioListTile<String>(
                    value: PaymentMethods.razorpayCard,
                    title: Text('Credit / Debit Card'),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),
          TextField(
            controller: _instructionsCtrl,
            maxLines: 2,
            decoration: const InputDecoration(
              labelText: 'Delivery Instructions (optional)',
              hintText: 'e.g. Leave at gate / call before arrival',
            ),
          ),

          const SizedBox(height: 20),
          FilledButton(
            onPressed: _placingOrder ? null : _placeOrder,
            child: _placingOrder
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : Text(
                    'Place Order • ${formatInr(cart.grandTotal, showDecimals: true)}',
                  ),
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }
}
