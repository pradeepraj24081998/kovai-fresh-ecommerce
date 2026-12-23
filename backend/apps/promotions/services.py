from django.core.exceptions import ValidationError
from django.utils import timezone
from .models import Coupon, CouponUsage, LoyaltyTransaction
from apps.customers.models import CustomerProfile

class PromotionService:
    @staticmethod
    def validate_and_apply_coupon(code, subtotal, user=None, delivery_fee=0):
        try:
            coupon = Coupon.objects.get(code=code.upper().strip())
        except Coupon.DoesNotExist:
            raise ValidationError("Invalid coupon code.")

        if not coupon.is_active:
            raise ValidationError("This coupon is no longer active.")

        now = timezone.now()
        if now < coupon.start_date:
            raise ValidationError("This coupon promotion has not started yet.")
        if now > coupon.end_date:
            raise ValidationError("This coupon has expired.")

        if coupon.times_used >= coupon.total_usage_limit:
            raise ValidationError("This coupon has reached its maximum global usage limit.")

        if subtotal < coupon.min_order_value:
            raise ValidationError(f"Coupon '{coupon.code}' requires a minimum order subtotal of ₹{coupon.min_order_value} to be applied.")

        if user and user.is_authenticated:
            user_uses = CouponUsage.objects.filter(coupon=coupon, user=user).count()
            if user_uses >= coupon.per_user_limit:
                raise ValidationError("You have already reached the maximum usage limit for this coupon.")

        discount = coupon.calculate_discount(subtotal, delivery_fee)
        return {
            'coupon_id': str(coupon.id),
            'code': coupon.code,
            'description': coupon.description,
            'discount': discount,
        }

    @staticmethod
    def record_coupon_usage(coupon_id, user, order_id, discount_applied):
        coupon = Coupon.objects.filter(id=coupon_id).first()
        if coupon and user and user.is_authenticated:
            coupon.times_used += 1
            coupon.save(update_fields=['times_used'])
            CouponUsage.objects.create(
                coupon=coupon,
                user=user,
                order_id=str(order_id),
                discount_applied=discount_applied
            )

    @staticmethod
    def award_purchase_points(user, order_amount):
        """1 loyalty point per ₹100 spent"""
        if not user or not user.is_authenticated:
            return 0
        points_to_add = int(order_amount // 100)
        if points_to_add <= 0:
            return 0
        
        profile, _ = CustomerProfile.objects.get_or_create(user=user)
        profile.loyalty_points += points_to_add
        profile.save(update_fields=['loyalty_points'])

        LoyaltyTransaction.objects.create(
            user=user,
            points=points_to_add,
            balance_after=profile.loyalty_points,
            action='PURCHASE_REWARD',
            reference_id=''
        )
        return points_to_add
