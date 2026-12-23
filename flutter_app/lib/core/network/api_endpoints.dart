/// Verified Django REST Framework endpoint constants from FLUTTER_MOBILE_BLUEPRINT.md.
/// Always include trailing slashes to avoid Django APPEND_SLASH 301 redirects.
class ApiEndpoints {
  // System & Health
  static const String health = '/health/';
  static const String ready = '/ready/';

  // Auth & Staff (/api/v1/auth/)
  static const String login = '/auth/login/';
  static const String refresh = '/auth/refresh/';
  static const String register = '/auth/register/';
  static const String me = '/auth/me/';
  static const String staff = '/auth/staff/';
  static String staffDetail(String id) => '/auth/staff/$id/';

  // Customers & Addresses (/api/v1/customers/)
  static const String customerProfiles = '/customers/profiles/';
  static const String customerProfileMe = '/customers/profiles/me/';
  static const String customerExportCsv = '/customers/profiles/export-csv/';
  static const String addresses = '/customers/addresses/';
  static String addressDetail(String id) => '/customers/addresses/$id/';

  // Catalog (/api/v1/catalog/)
  static const String categories = '/catalog/categories/';
  static const String categoryTree = '/catalog/categories/tree/';
  static String categoryDetail(String slug) => '/catalog/categories/$slug/';
  static const String brands = '/catalog/brands/';
  static String brandDetail(String slug) => '/catalog/brands/$slug/';
  static const String products = '/catalog/products/';
  static const String productSuggestions = '/catalog/products/suggestions/';
  static const String homeCurations = '/catalog/products/home_curations/';
  static String productDetail(String slugOrUuid) =>
      '/catalog/products/$slugOrUuid/';
  static String productRecommendations(String slugOrUuid) =>
      '/catalog/products/$slugOrUuid/recommendations/';
  static String productFlashDeal(String slugOrUuid) =>
      '/catalog/products/$slugOrUuid/flash-deal/';

  // Inventory (/api/v1/inventory/)
  static const String suppliers = '/inventory/suppliers/';
  static const String stockBatches = '/inventory/batches/';
  static const String inventoryLedger = '/inventory/ledger/';
  static const String stockAdjust = '/inventory/adjust/';
  static const String purchaseOrders = '/inventory/purchase-orders/';

  // Cart (/api/v1/cart/) — note session_key goes in query for GET/PATCH/DELETE, body for POST
  static const String cart = '/cart/';
  static const String cartAdd = '/cart/add/';
  static String cartItem(String itemId) => '/cart/items/$itemId/';
  static const String cartApplyCoupon = '/cart/apply-coupon/';

  // Orders (/api/v1/orders/orders/) — double segment & order_number lookup
  static const String orders = '/orders/orders/';
  static String orderDetail(String orderNumber) =>
      '/orders/orders/$orderNumber/';
  static String orderUpdateStatus(String orderNumber) =>
      '/orders/orders/$orderNumber/update_status/';
  static String orderAssignDriver(String orderNumber) =>
      '/orders/orders/$orderNumber/assign_driver/';
  static String orderCancel(String orderNumber) =>
      '/orders/orders/$orderNumber/cancel/';
  static String orderReorder(String orderNumber) =>
      '/orders/orders/$orderNumber/reorder/';
  static String orderInvoice(String orderNumber) =>
      '/orders/orders/$orderNumber/invoice/';

  // Payments (/api/v1/payments/) — uses Order UUID `order_id`
  static const String paymentCreateOrder = '/payments/create-order/';
  static const String paymentVerify = '/payments/verify/';
  static const String paymentTransactions = '/payments/transactions/';

  // Delivery (/api/v1/delivery/)
  static const String deliverySlots = '/delivery/slots/';
  static const String availableSlotsForDate =
      '/delivery/slots/available_for_date/';
  static const String deliveryExecutives = '/delivery/executives/';
  static const String deliveryAssignments = '/delivery/assignments/';
  static String deliveryAssignmentStatus(String id) =>
      '/delivery/assignments/$id/update_status/';
  static String deliveryAssignmentVerifyOtp(String id) =>
      '/delivery/assignments/$id/verify_otp/';

  // Promotions (/api/v1/promotions/)
  static const String coupons = '/promotions/coupons/';
  static String couponDetail(String code) => '/promotions/coupons/$code/';
  static const String applyCouponPreview = '/promotions/apply-coupon/';
  static const String loyaltyHistory = '/promotions/loyalty/history/';
  static const String seasons = '/promotions/seasons/';
  static const String offerings = '/promotions/offerings/';

  // Reviews (/api/v1/reviews/reviews/) — double segment
  static const String reviews = '/reviews/reviews/';
  static String reviewDetail(String id) => '/reviews/reviews/$id/';

  // Notifications (/api/v1/notifications/notifications/) — double segment
  static const String notifications = '/notifications/notifications/';
  static String notificationMarkRead(String id) =>
      '/notifications/notifications/$id/mark_read/';
  static const String notificationMarkAllRead =
      '/notifications/notifications/mark_all_read/';
  static const String whatsappContacts = '/notifications/whatsapp/contacts/';
  static const String whatsappExportCsv = '/notifications/whatsapp/export-csv/';

  // Reports (/api/v1/reports/)
  static const String reportsDashboard = '/reports/dashboard/';
  static const String exportSalesCsv = '/reports/export/sales/';
  static const String exportInventoryCsv = '/reports/export/inventory/';

  // Support (/api/v1/support/)
  static const String supportTickets = '/support/tickets/';
  static String supportTicketDetail(String id) => '/support/tickets/$id/';
  static String supportTicketReply(String id) => '/support/tickets/$id/reply/';
  static const String returnRefunds = '/support/refunds/';

  // Audit (/api/v1/audit/)
  static const String auditLogs = '/audit/logs/';

  // Settings (/api/v1/settings/) — store supports GET and PUT (no PATCH)
  static const String storeSettings = '/settings/store/';
  static const String deliveryZones = '/settings/zones/';
}
