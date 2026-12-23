from rest_framework import serializers
from .models import DeliverySlot, DeliveryExecutive, DeliveryAssignment

class DeliverySlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliverySlot
        fields = ['id', 'name', 'start_time', 'end_time', 'max_orders_per_day', 'is_active', 'display_order']

import uuid
from django.contrib.auth import get_user_model
from apps.accounts.models import RoleChoices

User = get_user_model()

class DeliveryExecutiveSerializer(serializers.ModelSerializer):
    name = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    is_active = serializers.BooleanField(required=False, default=True)
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, min_length=6
    )

    class Meta:
        model = DeliveryExecutive
        fields = [
            'id', 'user', 'name', 'phone', 'email', 'password', 'is_active',
            'vehicle_type', 'vehicle_number', 'is_available',
            'current_latitude', 'current_longitude',
            'rating', 'total_completed_orders', 'created_at',
        ]
        extra_kwargs = {
            'user': {'required': False, 'read_only': True},
            'created_at': {'read_only': True},
        }

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        if instance.user:
            rep['name'] = instance.user.full_name
            rep['phone'] = instance.user.phone or ''
            rep['email'] = instance.user.email or ''
            rep['is_active'] = instance.user.is_active
        return rep

    def validate_email(self, value):
        if not value:
            return value
        normalized = value.strip().lower()
        qs = User.objects.filter(email=normalized)
        if self.instance and self.instance.user_id:
            qs = qs.exclude(id=self.instance.user_id)
        if qs.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def create(self, validated_data):
        name = validated_data.pop('name', None) or self.initial_data.get('name', 'Delivery Partner')
        phone = validated_data.pop('phone', None) or self.initial_data.get('phone', '')
        email = (validated_data.pop('email', None) or self.initial_data.get('email', '')).strip().lower()
        password = validated_data.pop('password', None)
        is_active = validated_data.pop('is_active', True)
        user_id = self.initial_data.get('user')

        if user_id:
            user = User.objects.get(id=user_id)
        else:
            if not email:
                email = f"driver_{uuid.uuid4().hex[:6]}@freshsupermarket.in"

            name_parts = (name or 'Delivery Partner').strip().split(' ', 1)
            first_name = name_parts[0]
            last_name = name_parts[1] if len(name_parts) > 1 else ''

            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'phone': phone,
                    'first_name': first_name,
                    'last_name': last_name,
                    'role': RoleChoices.DELIVERY_EXECUTIVE,
                    'is_staff': True,
                    'is_active': is_active,
                }
            )
            if not created:
                if phone:
                    user.phone = phone
                if first_name:
                    user.first_name = first_name
                if last_name:
                    user.last_name = last_name
                user.role = RoleChoices.DELIVERY_EXECUTIVE
                user.is_staff = True
                user.is_active = is_active
                if password:
                    user.set_password(password)
                user.save()
            else:
                user.set_password(password or 'Driver@12345')
                user.save()

        executive, _ = DeliveryExecutive.objects.get_or_create(user=user, defaults=validated_data)
        for attr, val in validated_data.items():
            setattr(executive, attr, val)
        executive.save()
        return executive

    def update(self, instance, validated_data):
        name = validated_data.pop('name', None)
        if name is None and 'name' in self.initial_data:
            name = self.initial_data.get('name')

        phone = validated_data.pop('phone', None)
        if phone is None and 'phone' in self.initial_data:
            phone = self.initial_data.get('phone')

        email = validated_data.pop('email', None)
        if email is None and 'email' in self.initial_data:
            email = self.initial_data.get('email')

        password = validated_data.pop('password', None)
        is_active = validated_data.pop('is_active', None)

        if instance.user:
            user = instance.user
            if name is not None and str(name).strip():
                name_parts = str(name).strip().split(' ', 1)
                user.first_name = name_parts[0]
                user.last_name = name_parts[1] if len(name_parts) > 1 else ''
            if phone is not None:
                user.phone = str(phone).strip()
            if email is not None and str(email).strip():
                user.email = str(email).strip().lower()
            if is_active is not None:
                user.is_active = bool(is_active)
            if password:
                user.set_password(password)
            user.save()

        return super().update(instance, validated_data)

class DeliveryAssignmentSerializer(serializers.ModelSerializer):
    executive_name = serializers.CharField(source='executive.user.full_name', read_only=True)
    executive_phone = serializers.CharField(source='executive.user.phone', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    order_total = serializers.DecimalField(source='order.total_amount', max_digits=10, decimal_places=2, read_only=True)
    payment_method = serializers.CharField(source='order.payment_method', read_only=True)
    delivery_address = serializers.SerializerMethodField()

    class Meta:
        model = DeliveryAssignment
        fields = [
            'id', 'order', 'order_number', 'order_total', 'payment_method',
            'delivery_address', 'executive', 'executive_name', 'executive_phone',
            'status', 'assigned_at', 'accepted_at', 'picked_up_at', 'delivered_at',
            'notes', 'cod_collected', 'otp_verified'
        ]
        read_only_fields = ['id', 'assigned_at', 'otp_verified']

    def get_delivery_address(self, obj):
        addr = obj.order.shipping_address
        if not addr:
            return None
        return {
            'recipient_name': addr.recipient_name,
            'phone': addr.phone,
            'house_flat_no': addr.house_flat_no,
            'apartment_road': addr.apartment_road,
            'landmark': addr.landmark,
            'city': addr.city,
            'pincode': addr.pincode,
        }

class CompleteDeliveryWithOTPSerializer(serializers.Serializer):
    otp = serializers.CharField(max_length=10)
    cod_collected = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0.00)
