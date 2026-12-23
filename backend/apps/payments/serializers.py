from rest_framework import serializers
from .models import PaymentTransaction

class PaymentTransactionSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = PaymentTransaction
        fields = [
            'id', 'order', 'order_number', 'gateway', 'gateway_order_id',
            'gateway_payment_id', 'amount', 'currency', 'status',
            'idempotency_key', 'created_at'
        ]
        read_only_fields = ['id', 'status', 'created_at']

class CreateRazorpayOrderSerializer(serializers.Serializer):
    order_id = serializers.UUIDField()
    idempotency_key = serializers.CharField(required=False, default='')

class VerifyPaymentSerializer(serializers.Serializer):
    order_id = serializers.UUIDField()
    gateway_order_id = serializers.CharField()
    gateway_payment_id = serializers.CharField()
    gateway_signature = serializers.CharField()
