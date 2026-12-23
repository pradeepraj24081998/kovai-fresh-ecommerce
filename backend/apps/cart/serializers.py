from rest_framework import serializers
from .models import Cart, CartItem
from apps.catalog.serializers import ProductListSerializer, ProductVariantSerializer
from apps.promotions.serializers import CouponSerializer

class CartItemSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)
    variant = ProductVariantSerializer(read_only=True)
    total_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    is_in_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'variant', 'quantity', 'unit_price', 'total_price', 'is_in_stock']

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    coupon = CouponSerializer(read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    delivery_fee = serializers.DecimalField(max_digits=6, decimal_places=2, read_only=True)
    tax_amount = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)
    discount_amount = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)
    grand_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Cart
        fields = [
            'id', 'items', 'coupon', 'delivery_slot', 'delivery_date',
            'item_count', 'subtotal', 'delivery_fee', 'tax_amount',
            'discount_amount', 'grand_total'
        ]

class AddToCartSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    variant_id = serializers.UUIDField(required=False, allow_null=True)
    quantity = serializers.IntegerField(default=1, min_value=1)
    session_key = serializers.CharField(required=False, allow_blank=True, default='')

class UpdateCartItemSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0)
