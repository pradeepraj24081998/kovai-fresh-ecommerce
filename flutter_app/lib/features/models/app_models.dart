import '../../core/utils/formatters.dart';

class AppUser {
  const AppUser({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.phone,
    required this.role,
    this.avatar,
  });

  final String id;
  final String email;
  final String firstName;
  final String lastName;
  final String phone;
  final String role;
  final String? avatar;

  String get fullName {
    final name = '$firstName $lastName'.trim();
    return name.isEmpty ? email : name;
  }

  factory AppUser.fromJson(Map<String, dynamic> json) => AppUser(
        id: (json['id'] ?? '').toString(),
        email: (json['email'] ?? '').toString(),
        firstName: (json['first_name'] ?? '').toString(),
        lastName: (json['last_name'] ?? '').toString(),
        phone: (json['phone'] ?? '').toString(),
        role: (json['role'] ?? 'CUSTOMER').toString(),
        avatar: json['avatar']?.toString(),
      );
}

class StoreSettingsModel {
  const StoreSettingsModel({
    required this.storeName,
    required this.tagline,
    required this.supportPhone,
    required this.supportEmail,
    required this.address,
    required this.city,
    required this.state,
    required this.pincode,
    required this.currencySymbol,
    required this.deliveryCharge,
    required this.freeDeliveryThreshold,
    required this.minOrderAmount,
    required this.isStoreOpen,
    required this.openingTime,
    required this.closingTime,
    this.logo,
    this.gstin = '',
    this.fssaiLicense = '',
  });

  final String storeName;
  final String tagline;
  final String? logo;
  final String supportPhone;
  final String supportEmail;
  final String address;
  final String city;
  final String state;
  final String pincode;
  final String gstin;
  final String fssaiLicense;
  final String currencySymbol;
  final double deliveryCharge;
  final double freeDeliveryThreshold;
  final double minOrderAmount;
  final bool isStoreOpen;
  final String openingTime;
  final String closingTime;

  factory StoreSettingsModel.fromJson(Map<String, dynamic> json) =>
      StoreSettingsModel(
        storeName: (json['store_name'] ?? 'Kovai Fresh Supermarket').toString(),
        tagline: (json['tagline'] ?? '').toString(),
        logo: json['logo']?.toString(),
        supportPhone: (json['support_phone'] ?? '').toString(),
        supportEmail: (json['support_email'] ?? '').toString(),
        address: (json['address'] ?? '').toString(),
        city: (json['city'] ?? '').toString(),
        state: (json['state'] ?? '').toString(),
        pincode: (json['pincode'] ?? '').toString(),
        gstin: (json['gstin'] ?? '').toString(),
        fssaiLicense: (json['fssai_license'] ?? '').toString(),
        currencySymbol: (json['currency_symbol'] ?? '₹').toString(),
        deliveryCharge: parseDouble(json['delivery_charge'], 35),
        freeDeliveryThreshold: parseDouble(json['free_delivery_threshold'], 499),
        minOrderAmount: parseDouble(json['min_order_amount'], 99),
        isStoreOpen: parseBool(json['is_store_open'], true),
        openingTime: (json['opening_time'] ?? '07:00').toString(),
        closingTime: (json['closing_time'] ?? '22:00').toString(),
      );
}

class CategoryModel {
  const CategoryModel({
    required this.id,
    required this.name,
    required this.tamilName,
    required this.slug,
    this.image,
    this.iconName = '',
    this.isFeatured = false,
    this.children = const [],
  });

  final String id;
  final String name;
  final String tamilName;
  final String slug;
  final String? image;
  final String iconName;
  final bool isFeatured;
  final List<CategoryModel> children;

  String displayName(String langCode) =>
      langCode == 'ta' && tamilName.isNotEmpty ? tamilName : name;

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
        id: (json['id'] ?? '').toString(),
        name: (json['name'] ?? '').toString(),
        tamilName: (json['tamil_name'] ?? '').toString(),
        slug: (json['slug'] ?? '').toString(),
        image: json['image']?.toString(),
        iconName: (json['icon_name'] ?? '').toString(),
        isFeatured: parseBool(json['is_featured']),
        children: (json['children'] as List? ?? const [])
            .whereType<Map<String, dynamic>>()
            .map(CategoryModel.fromJson)
            .toList(),
      );
}

class ProductVariantModel {
  const ProductVariantModel({
    required this.id,
    required this.name,
    required this.sku,
    required this.mrp,
    required this.sellingPrice,
    required this.stockQuantity,
    required this.isDefault,
  });

  final String id;
  final String name;
  final String sku;
  final double mrp;
  final double sellingPrice;
  final int stockQuantity;
  final bool isDefault;

  factory ProductVariantModel.fromJson(Map<String, dynamic> json) =>
      ProductVariantModel(
        id: (json['id'] ?? '').toString(),
        name: (json['name'] ?? '').toString(),
        sku: (json['sku'] ?? '').toString(),
        mrp: parseDouble(json['mrp']),
        sellingPrice: parseDouble(json['selling_price']),
        stockQuantity: parseInt(json['stock_quantity']),
        isDefault: parseBool(json['is_default']),
      );
}

class ProductModel {
  const ProductModel({
    required this.id,
    required this.name,
    required this.tamilName,
    required this.slug,
    required this.sku,
    required this.shortDescription,
    required this.categoryName,
    required this.brandName,
    required this.unit,
    required this.weightOrVolume,
    required this.mrp,
    required this.sellingPrice,
    required this.discountPercentage,
    required this.gstPercentage,
    required this.stockQuantity,
    required this.isInStock,
    required this.isFlashDeal,
    required this.rating,
    required this.reviewCount,
    required this.primaryImage,
    this.longDescription = '',
    this.maxOrderQuantity = 10,
    this.flashDealEnd,
    this.variants = const [],
    this.galleryImages = const [],
  });

  final String id;
  final String name;
  final String tamilName;
  final String slug;
  final String sku;
  final String shortDescription;
  final String longDescription;
  final String categoryName;
  final String brandName;
  final String unit;
  final String weightOrVolume;
  final double mrp;
  final double sellingPrice;
  final int discountPercentage;
  final double gstPercentage;
  final int stockQuantity;
  final int maxOrderQuantity;
  final bool isInStock;
  final bool isFlashDeal;
  final DateTime? flashDealEnd;
  final double rating;
  final int reviewCount;
  final String primaryImage;
  final List<ProductVariantModel> variants;
  final List<String> galleryImages;

  String displayName(String langCode) =>
      langCode == 'ta' && tamilName.isNotEmpty ? tamilName : name;

  factory ProductModel.fromJson(Map<String, dynamic> json) {
    final categoryField = json['category'];
    final brandField = json['brand'];
    final rawImages = (json['images'] as List? ?? const [])
        .whereType<Map<String, dynamic>>()
        .map((e) => (e['display_src'] ?? e['image_url'] ?? e['image'] ?? '')
            .toString())
        .where((s) => s.isNotEmpty)
        .toList();

    final primary =
        (json['primary_image'] ?? json['thumbnail_url'] ?? '').toString();
    if (primary.isNotEmpty && !rawImages.contains(primary)) {
      rawImages.insert(0, primary);
    }

    return ProductModel(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      tamilName: (json['tamil_name'] ?? '').toString(),
      slug: (json['slug'] ?? '').toString(),
      sku: (json['sku'] ?? '').toString(),
      shortDescription: (json['short_description'] ?? '').toString(),
      longDescription: (json['long_description'] ?? '').toString(),
      categoryName: json['category_name']?.toString() ??
          (categoryField is Map ? (categoryField['name'] ?? '').toString() : ''),
      brandName: json['brand_name']?.toString() ??
          (brandField is Map ? (brandField['name'] ?? '').toString() : ''),
      unit: (json['unit'] ?? '').toString(),
      weightOrVolume: (json['weight_or_volume'] ?? '').toString(),
      mrp: parseDouble(json['mrp']),
      sellingPrice: parseDouble(json['selling_price']),
      discountPercentage: parseInt(json['discount_percentage']),
      gstPercentage: parseDouble(json['gst_percentage'], 5),
      stockQuantity: parseInt(json['stock_quantity']),
      maxOrderQuantity: parseInt(json['max_order_quantity'], 10),
      isInStock: parseBool(json['is_in_stock'], true),
      isFlashDeal: parseBool(json['is_flash_deal']),
      flashDealEnd: parseDateTime(json['flash_deal_end']),
      rating: parseDouble(json['rating'], 4.5),
      reviewCount: parseInt(json['review_count']),
      primaryImage: primary,
      variants: (json['variants'] as List? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(ProductVariantModel.fromJson)
          .toList(),
      galleryImages: rawImages,
    );
  }
}

class CouponModel {
  const CouponModel({
    required this.id,
    required this.code,
    required this.description,
    required this.discountType,
    required this.discountValue,
    required this.minOrderValue,
    this.maxDiscountAmount,
    this.isValidNow = true,
  });

  final String id;
  final String code;
  final String description;
  final String discountType;
  final double discountValue;
  final double minOrderValue;
  final double? maxDiscountAmount;
  final bool isValidNow;

  factory CouponModel.fromJson(Map<String, dynamic> json) => CouponModel(
        id: (json['id'] ?? '').toString(),
        code: (json['code'] ?? '').toString(),
        description: (json['description'] ?? '').toString(),
        discountType: (json['discount_type'] ?? 'FIXED').toString(),
        discountValue: parseDouble(json['discount_value']),
        minOrderValue: parseDouble(json['min_order_value']),
        maxDiscountAmount: json['max_discount_amount'] != null
            ? parseDouble(json['max_discount_amount'])
            : null,
        isValidNow: parseBool(json['is_valid_now'], true),
      );
}

class CartItemModel {
  const CartItemModel({
    required this.id,
    required this.product,
    this.variant,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
    required this.isInStock,
  });

  final String id;
  final ProductModel product;
  final ProductVariantModel? variant;
  final int quantity;
  final double unitPrice;
  final double totalPrice;
  final bool isInStock;

  factory CartItemModel.fromJson(Map<String, dynamic> json) => CartItemModel(
        id: (json['id'] ?? '').toString(),
        product: ProductModel.fromJson(
          (json['product'] as Map<String, dynamic>?) ?? const {},
        ),
        variant: json['variant'] is Map<String, dynamic>
            ? ProductVariantModel.fromJson(
                json['variant'] as Map<String, dynamic>)
            : null,
        quantity: parseInt(json['quantity'], 1),
        unitPrice: parseDouble(json['unit_price']),
        totalPrice: parseDouble(json['total_price']),
        isInStock: parseBool(json['is_in_stock'], true),
      );
}

class CartModel {
  const CartModel({
    required this.id,
    required this.items,
    this.coupon,
    required this.itemCount,
    required this.subtotal,
    required this.deliveryFee,
    required this.taxAmount,
    required this.discountAmount,
    required this.grandTotal,
  });

  final String id;
  final List<CartItemModel> items;
  final CouponModel? coupon;
  final int itemCount;
  final double subtotal;
  final double deliveryFee;
  final double taxAmount;
  final double discountAmount;
  final double grandTotal;

  static const empty = CartModel(
    id: '',
    items: [],
    itemCount: 0,
    subtotal: 0,
    deliveryFee: 0,
    taxAmount: 0,
    discountAmount: 0,
    grandTotal: 0,
  );

  factory CartModel.fromJson(Map<String, dynamic> json) => CartModel(
        id: (json['id'] ?? '').toString(),
        items: (json['items'] as List? ?? const [])
            .whereType<Map<String, dynamic>>()
            .map(CartItemModel.fromJson)
            .toList(),
        coupon: json['coupon'] is Map<String, dynamic>
            ? CouponModel.fromJson(json['coupon'] as Map<String, dynamic>)
            : null,
        itemCount: parseInt(json['item_count']),
        subtotal: parseDouble(json['subtotal']),
        deliveryFee: parseDouble(json['delivery_fee']),
        taxAmount: parseDouble(json['tax_amount']),
        discountAmount: parseDouble(json['discount_amount']),
        grandTotal: parseDouble(json['grand_total']),
      );
}

class AddressModel {
  const AddressModel({
    required this.id,
    required this.type,
    required this.isDefault,
    required this.recipientName,
    required this.phone,
    required this.houseFlatNo,
    required this.apartmentRoad,
    required this.landmark,
    required this.city,
    required this.state,
    required this.pincode,
    this.formattedAddress = '',
  });

  final String id;
  final String type;
  final bool isDefault;
  final String recipientName;
  final String phone;
  final String houseFlatNo;
  final String apartmentRoad;
  final String landmark;
  final String city;
  final String state;
  final String pincode;
  final String formattedAddress;

  factory AddressModel.fromJson(Map<String, dynamic> json) => AddressModel(
        id: (json['id'] ?? '').toString(),
        type: (json['type'] ?? 'HOME').toString(),
        isDefault: parseBool(json['is_default']),
        recipientName: (json['recipient_name'] ?? '').toString(),
        phone: (json['phone'] ?? '').toString(),
        houseFlatNo: (json['house_flat_no'] ?? '').toString(),
        apartmentRoad: (json['apartment_road'] ?? '').toString(),
        landmark: (json['landmark'] ?? '').toString(),
        city: (json['city'] ?? '').toString(),
        state: (json['state'] ?? '').toString(),
        pincode: (json['pincode'] ?? '').toString(),
        formattedAddress: (json['formatted_address'] ?? '').toString(),
      );
}

class DeliverySlotModel {
  const DeliverySlotModel({
    required this.id,
    required this.name,
    required this.startTime,
    required this.endTime,
    this.isAvailable = true,
    this.bookedCount = 0,
    this.capacity = 25,
  });

  final String id;
  final String name;
  final String startTime;
  final String endTime;
  final bool isAvailable;
  final int bookedCount;
  final int capacity;

  factory DeliverySlotModel.fromJson(Map<String, dynamic> json) =>
      DeliverySlotModel(
        id: (json['id'] ?? '').toString(),
        name: (json['name'] ?? '').toString(),
        startTime: (json['start_time'] ?? '').toString(),
        endTime: (json['end_time'] ?? '').toString(),
        isAvailable: parseBool(json['is_available'], true),
        bookedCount: parseInt(json['booked_count']),
        capacity: parseInt(json['capacity'] ?? json['max_orders_per_day'], 25),
      );
}

class OrderSummaryModel {
  const OrderSummaryModel({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.paymentStatus,
    required this.paymentMethod,
    required this.itemCount,
    required this.slotName,
    required this.deliveryDate,
    required this.totalAmount,
    this.invoiceNumber,
    this.createdAt,
  });

  final String id;
  final String orderNumber;
  final String status;
  final String paymentStatus;
  final String paymentMethod;
  final int itemCount;
  final String slotName;
  final String deliveryDate;
  final double totalAmount;
  final String? invoiceNumber;
  final DateTime? createdAt;

  factory OrderSummaryModel.fromJson(Map<String, dynamic> json) =>
      OrderSummaryModel(
        id: (json['id'] ?? '').toString(),
        orderNumber: (json['order_number'] ?? '').toString(),
        status: (json['status'] ?? 'PLACED').toString(),
        paymentStatus: (json['payment_status'] ?? 'PENDING').toString(),
        paymentMethod: (json['payment_method'] ?? 'COD').toString(),
        itemCount: parseInt(json['item_count']),
        slotName: (json['slot_name'] ?? '').toString(),
        deliveryDate: (json['delivery_date'] ?? '').toString(),
        totalAmount: parseDouble(json['total_amount']),
        invoiceNumber: json['invoice_number']?.toString(),
        createdAt: parseDateTime(json['created_at']),
      );
}

class DeliveryAssignmentModel {
  const DeliveryAssignmentModel({
    required this.id,
    required this.orderNumber,
    required this.orderTotal,
    required this.paymentMethod,
    required this.status,
    required this.recipientName,
    required this.phone,
    required this.addressLine,
    required this.otpVerified,
    required this.codCollected,
  });

  final String id;
  final String orderNumber;
  final double orderTotal;
  final String paymentMethod;
  final String status;
  final String recipientName;
  final String phone;
  final String addressLine;
  final bool otpVerified;
  final double codCollected;

  factory DeliveryAssignmentModel.fromJson(Map<String, dynamic> json) {
    final addr = json['delivery_address'] as Map<String, dynamic>? ?? const {};
    final parts = [
      addr['house_flat_no'],
      addr['apartment_road'],
      addr['landmark'],
      addr['city'],
      addr['pincode'],
    ]
        .map((e) => (e ?? '').toString().trim())
        .where((e) => e.isNotEmpty)
        .toList();

    return DeliveryAssignmentModel(
      id: (json['id'] ?? '').toString(),
      orderNumber: (json['order_number'] ?? '').toString(),
      orderTotal: parseDouble(json['order_total']),
      paymentMethod: (json['payment_method'] ?? 'COD').toString(),
      status: (json['status'] ?? 'ASSIGNED').toString(),
      recipientName: (addr['recipient_name'] ?? 'Customer').toString(),
      phone: (addr['phone'] ?? '').toString(),
      addressLine: parts.join(', '),
      otpVerified: parseBool(json['otp_verified']),
      codCollected: parseDouble(json['cod_collected']),
    );
  }
}

class ReviewModel {
  const ReviewModel({
    required this.id,
    required this.userName,
    required this.rating,
    required this.title,
    required this.comment,
    required this.isVerifiedPurchase,
    this.createdAt,
  });

  final String id;
  final String userName;
  final int rating;
  final String title;
  final String comment;
  final bool isVerifiedPurchase;
  final DateTime? createdAt;

  factory ReviewModel.fromJson(Map<String, dynamic> json) => ReviewModel(
        id: (json['id'] ?? '').toString(),
        userName: (json['user_name'] ?? 'Customer').toString(),
        rating: parseInt(json['rating'], 5),
        title: (json['title'] ?? '').toString(),
        comment: (json['comment'] ?? '').toString(),
        isVerifiedPurchase: parseBool(json['is_verified_purchase']),
        createdAt: parseDateTime(json['created_at']),
      );
}

class NotificationModel {
  const NotificationModel({
    required this.id,
    required this.title,
    required this.message,
    required this.channel,
    required this.isRead,
    this.createdAt,
  });

  final String id;
  final String title;
  final String message;
  final String channel;
  final bool isRead;
  final DateTime? createdAt;

  factory NotificationModel.fromJson(Map<String, dynamic> json) =>
      NotificationModel(
        id: (json['id'] ?? '').toString(),
        title: (json['title'] ?? '').toString(),
        message: (json['message'] ?? '').toString(),
        channel: (json['channel'] ?? 'IN_APP').toString(),
        isRead: parseBool(json['is_read']),
        createdAt: parseDateTime(json['created_at']),
      );
}

class SupportTicketModel {
  const SupportTicketModel({
    required this.id,
    required this.ticketNumber,
    required this.category,
    required this.subject,
    required this.status,
    required this.orderNumber,
    required this.messages,
  });

  final String id;
  final String ticketNumber;
  final String category;
  final String subject;
  final String status;
  final String orderNumber;
  final List<Map<String, dynamic>> messages;

  factory SupportTicketModel.fromJson(Map<String, dynamic> json) =>
      SupportTicketModel(
        id: (json['id'] ?? '').toString(),
        ticketNumber: (json['ticket_number'] ?? '').toString(),
        category: (json['category'] ?? 'OTHER').toString(),
        subject: (json['subject'] ?? '').toString(),
        status: (json['status'] ?? 'OPEN').toString(),
        orderNumber: (json['order_number'] ?? '').toString(),
        messages: (json['messages'] as List? ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList(),
      );
}
