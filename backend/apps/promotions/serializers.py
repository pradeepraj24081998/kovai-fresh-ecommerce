from rest_framework import serializers
from .models import Coupon, CouponUsage, LoyaltyTransaction, SeasonMaster, OfferingMaster

class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            'id', 'code', 'description', 'discount_type', 'discount_value',
            'min_order_value', 'max_discount_amount', 'start_date', 'end_date',
            'total_usage_limit', 'per_user_limit', 'times_used', 'is_active', 'is_valid_now'
        ]

class ApplyCouponSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=30)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2)
    delivery_fee = serializers.DecimalField(max_digits=6, decimal_places=2, required=False, default=0.00)

class LoyaltyTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoyaltyTransaction
        fields = ['id', 'points', 'balance_after', 'action', 'reference_id', 'created_at']

class OfferingMasterSerializer(serializers.ModelSerializer):
    season_name = serializers.CharField(source='season.name', read_only=True)
    season_icon = serializers.CharField(source='season.icon', read_only=True)

    class Meta:
        model = OfferingMaster
        fields = [
            'id', 'season', 'season_name', 'season_icon', 'title', 'tamil_title',
            'coupon_code', 'discount_type', 'discount_value', 'discount_label',
            'min_order_value', 'target_link', 'whatsapp_template',
            'is_featured', 'is_active', 'created_at'
        ]

class SeasonMasterSerializer(serializers.ModelSerializer):
    offerings = OfferingMasterSerializer(many=True, read_only=True)
    offerings_count = serializers.SerializerMethodField()

    class Meta:
        model = SeasonMaster
        fields = [
            'id', 'name', 'tamil_name', 'code', 'icon', 'start_date', 'end_date',
            'theme_color', 'banner_url', 'description', 'display_order',
            'is_active', 'offerings', 'offerings_count', 'created_at'
        ]

    def get_offerings_count(self, obj):
        return obj.offerings.count()
