from rest_framework import serializers
from .models import Order, OrderItem, OrderStatusHistory
from apps.customers.serializers import AddressSerializer
from apps.delivery.serializers import DeliverySlotSerializer

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'variant_name', 'unit_price', 'quantity', 'tax_rate', 'tax_amount', 'total_price', 'hsn_code']

class OrderStatusHistorySerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True, default='System')

    class Meta:
        model = OrderStatusHistory
        fields = ['id', 'status', 'notes', 'created_by_name', 'created_at']

class OrderListSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.user.full_name', read_only=True)
    customer_phone = serializers.CharField(source='customer.user.phone', read_only=True)
    item_count = serializers.IntegerField(source='items.count', read_only=True)
    slot_name = serializers.CharField(source='delivery_slot.name', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'status', 'payment_status', 'payment_method',
            'customer_name', 'customer_phone', 'item_count', 'slot_name',
            'delivery_date', 'total_amount', 'invoice_number', 'created_at'
        ]

class OrderDetailSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.user.full_name', read_only=True)
    customer_phone = serializers.CharField(source='customer.user.phone', read_only=True)
    customer_email = serializers.EmailField(source='customer.user.email', read_only=True)
    shipping_address = AddressSerializer(read_only=True)
    delivery_slot = DeliverySlotSerializer(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    timeline = OrderStatusHistorySerializer(many=True, read_only=True)
    assigned_driver = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'status', 'payment_status', 'payment_method',
            'customer_name', 'customer_phone', 'customer_email',
            'shipping_address', 'delivery_slot', 'delivery_date', 'delivery_otp',
            'subtotal', 'delivery_fee', 'tax_amount', 'discount_amount', 'total_amount',
            'coupon_code', 'special_instructions', 'invoice_number',
            'items', 'timeline', 'assigned_driver', 'created_at', 'updated_at'
        ]

    def get_assigned_driver(self, obj):
        assignment = getattr(obj, 'delivery_assignment', None)
        if not assignment:
            return None
        exec_profile = assignment.executive
        return {
            'id': str(exec_profile.id),
            'name': exec_profile.user.full_name,
            'phone': exec_profile.user.phone,
            'vehicle': f"{exec_profile.vehicle_type} ({exec_profile.vehicle_number})",
            'status': assignment.status,
        }

class CreateOrderSerializer(serializers.Serializer):
    cart_id = serializers.UUIDField()
    address_id = serializers.UUIDField()
    slot_id = serializers.UUIDField()
    delivery_date = serializers.DateField()
    payment_method = serializers.ChoiceField(choices=[
        'COD', 'CASH_ON_DELIVERY',
        'RAZORPAY', 'RAZORPAY_UPI', 'RAZORPAY_CARD', 'RAZORPAY_NETBANKING',
        'UPI', 'WALLET'
    ])
    special_instructions = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_payment_method(self, value):
        val = str(value).upper().strip()
        if val in ['CASH_ON_DELIVERY', 'COD']:
            return 'COD'
        if val in ['RAZORPAY', 'RAZORPAY_UPI', 'UPI']:
            return 'RAZORPAY_UPI'
        return val


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[
        'CONFIRMED', 'PROCESSING', 'PICKING', 'PACKED',
        'READY_FOR_DELIVERY', 'ASSIGNED', 'OUT_FOR_DELIVERY',
        'DELIVERED', 'CANCELLED'
    ])
    notes = serializers.CharField(required=False, allow_blank=True, default='')
