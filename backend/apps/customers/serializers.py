from rest_framework import serializers
from .models import CustomerProfile, Address
from django.db.models import Sum

class AddressSerializer(serializers.ModelSerializer):
    formatted_address = serializers.SerializerMethodField()

    class Meta:
        model = Address
        fields = [
            'id', 'type', 'is_default', 'recipient_name', 'phone',
            'house_flat_no', 'apartment_road', 'landmark',
            'city', 'state', 'pincode', 'latitude', 'longitude',
            'formatted_address', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def get_formatted_address(self, obj):
        landmark_str = None
        if obj.landmark:
            landmark_str = obj.landmark if obj.landmark.lower().startswith('near ') else f"Near {obj.landmark}"

        parts = [
            obj.house_flat_no,
            obj.apartment_road,
            landmark_str,
            obj.city,
            f"{obj.state} - {obj.pincode}" if obj.pincode else obj.state
        ]
        return ", ".join(p for p in parts if p)

class CustomerProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    full_name = serializers.CharField(source='user.full_name', read_only=True)
    phone = serializers.SerializerMethodField()
    primary_address = serializers.SerializerMethodField()
    formatted_address = serializers.SerializerMethodField()
    order_count = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()
    last_order_date = serializers.SerializerMethodField()
    addresses = AddressSerializer(many=True, read_only=True)

    class Meta:
        model = CustomerProfile
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name', 'phone',
            'wallet_balance', 'loyalty_points', 'preferred_language',
            'primary_address', 'formatted_address', 'order_count', 'total_spent',
            'last_order_date', 'addresses', 'created_at'
        ]
        read_only_fields = ['id', 'wallet_balance', 'loyalty_points', 'created_at']

    def get_phone(self, obj):
        if obj.user.phone:
            return obj.user.phone
        addr = obj.addresses.first()
        return addr.phone if addr else ''

    def get_primary_address(self, obj):
        addr = obj.addresses.filter(is_default=True).first() or obj.addresses.first()
        if addr:
            return AddressSerializer(addr).data
        return None

    def get_formatted_address(self, obj):
        addr = obj.addresses.filter(is_default=True).first() or obj.addresses.first()
        if addr:
            return AddressSerializer(addr).data.get('formatted_address', '')
        return 'No primary address on file'

    def get_order_count(self, obj):
        return obj.orders.count()

    def get_total_spent(self, obj):
        total = obj.orders.aggregate(s=Sum('total_amount'))['s']
        return float(total or 0)

    def get_last_order_date(self, obj):
        last_order = obj.orders.order_by('-created_at').first()
        return last_order.created_at.strftime('%Y-%m-%d %H:%M') if last_order else None
