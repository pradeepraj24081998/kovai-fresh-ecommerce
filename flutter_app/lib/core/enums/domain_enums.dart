/// Exact backend string enum constants from FLUTTER_MOBILE_BLUEPRINT.md Section 7.
class UserRoles {
  static const String superAdmin = 'SUPER_ADMIN';
  static const String storeAdmin = 'STORE_ADMIN';
  static const String storeManager = 'STORE_MANAGER';
  static const String inventoryManager = 'INVENTORY_MANAGER';
  static const String orderManager = 'ORDER_MANAGER';
  static const String deliveryManager = 'DELIVERY_MANAGER';
  static const String deliveryExecutive = 'DELIVERY_EXECUTIVE';
  static const String customerSupport = 'CUSTOMER_SUPPORT';
  static const String customer = 'CUSTOMER';

  static bool isDeliveryRole(String role) => const [
        deliveryExecutive,
        deliveryManager,
        superAdmin,
        storeAdmin,
      ].contains(role);

  static bool isStaffRole(String role) => role != customer;
}

class OrderStatuses {
  static const String placed = 'PLACED';
  static const String paymentPending = 'PAYMENT_PENDING';
  static const String confirmed = 'CONFIRMED';
  static const String processing = 'PROCESSING';
  static const String picking = 'PICKING';
  static const String packed = 'PACKED';
  static const String readyForDelivery = 'READY_FOR_DELIVERY';
  static const String assigned = 'ASSIGNED';
  static const String outForDelivery = 'OUT_FOR_DELIVERY';
  static const String delivered = 'DELIVERED';
  static const String cancelled = 'CANCELLED';
  static const String returnRequested = 'RETURN_REQUESTED';
  static const String returned = 'RETURNED';
  static const String refunded = 'REFUNDED';

  static bool canCancel(String status) =>
      status != outForDelivery && status != delivered && status != cancelled;

  static String label(String status) =>
      status.replaceAll('_', ' ').toLowerCase().split(' ').map((w) {
        if (w.isEmpty) return w;
        return '${w[0].toUpperCase()}${w.substring(1)}';
      }).join(' ');
}

class PaymentMethods {
  static const String cod = 'COD';
  static const String razorpayUpi = 'RAZORPAY_UPI';
  static const String razorpayCard = 'RAZORPAY_CARD';
  static const String razorpayNetbanking = 'RAZORPAY_NETBANKING';
  static const String wallet = 'WALLET';
}

class DeliveryAssignmentStatuses {
  static const String assigned = 'ASSIGNED';
  static const String accepted = 'ACCEPTED';
  static const String pickedUp = 'PICKED_UP';
  static const String outForDelivery = 'OUT_FOR_DELIVERY';
  static const String arrived = 'ARRIVED';
  static const String delivered = 'DELIVERED';
  static const String failed = 'FAILED';

  static const List<String> workflow = [
    assigned,
    accepted,
    pickedUp,
    outForDelivery,
    arrived,
    delivered,
  ];
}

class TicketCategories {
  static const List<MapEntry<String, String>> all = [
    MapEntry('ORDER_ISSUE', 'Order Related'),
    MapEntry('PAYMENT_ISSUE', 'Payment / Refund'),
    MapEntry('DELIVERY_ISSUE', 'Delivery Issue'),
    MapEntry('PRODUCT_QUALITY', 'Product Quality'),
    MapEntry('OTHER', 'Other Enquiry'),
  ];
}
