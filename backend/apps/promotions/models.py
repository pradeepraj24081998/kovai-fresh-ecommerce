from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid

class DiscountType(models.TextChoices):
    PERCENTAGE = 'PERCENTAGE', 'Percentage (%)'
    FIXED = 'FIXED', 'Fixed Amount (₹)'
    FREE_DELIVERY = 'FREE_DELIVERY', 'Free Delivery'

class Coupon(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=30, unique=True, db_index=True)
    description = models.CharField(max_length=255)
    discount_type = models.CharField(max_length=20, choices=DiscountType.choices, default=DiscountType.PERCENTAGE)
    discount_value = models.DecimalField(max_digits=8, decimal_places=2)
    min_order_value = models.DecimalField(max_digits=10, decimal_places=2, default=299.00)
    max_discount_amount = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    
    start_date = models.DateTimeField(default=timezone.now)
    end_date = models.DateTimeField()
    
    total_usage_limit = models.PositiveIntegerField(default=1000)
    per_user_limit = models.PositiveIntegerField(default=1)
    times_used = models.PositiveIntegerField(default=0)
    
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.code = self.code.upper().strip()
        super().save(*args, **kwargs)

    @property
    def is_valid_now(self):
        now = timezone.now()
        return self.is_active and self.start_date <= now <= self.end_date and self.times_used < self.total_usage_limit

    def calculate_discount(self, subtotal, delivery_fee=0):
        if not self.is_valid_now or subtotal < self.min_order_value:
            return 0
        if self.discount_type == DiscountType.PERCENTAGE:
            discount = (subtotal * self.discount_value) / 100
            if self.max_discount_amount:
                discount = min(discount, self.max_discount_amount)
            return round(discount, 2)
        elif self.discount_type == DiscountType.FIXED:
            return min(self.discount_value, subtotal)
        elif self.discount_type == DiscountType.FREE_DELIVERY:
            return delivery_fee
        return 0

    def __str__(self):
        return f"{self.code} - {self.description}"

class CouponUsage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    coupon = models.ForeignKey(Coupon, on_delete=models.CASCADE, related_name='usages')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='coupon_usages')
    order_id = models.CharField(max_length=100, blank=True)
    discount_applied = models.DecimalField(max_digits=8, decimal_places=2)
    used_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} used {self.coupon.code} on {self.used_at}"

class LoyaltyTransaction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='loyalty_history')
    points = models.IntegerField(help_text="Positive for earned, negative for redeemed")
    balance_after = models.PositiveIntegerField()
    action = models.CharField(max_length=50) # 'PURCHASE_REWARD', 'REDEEM_DISCOUNT', etc.
    reference_id = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email}: {self.points:+d} points ({self.action})"


class SeasonMaster(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    tamil_name = models.CharField(max_length=150, blank=True)
    code = models.CharField(max_length=50, unique=True, db_index=True)
    icon = models.CharField(max_length=10, default='🌾')
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    theme_color = models.CharField(max_length=30, default='#10b981')
    banner_url = models.URLField(max_length=500, blank=True)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', '-created_at']

    def __str__(self):
        return f"{self.icon} {self.name} ({self.code})"


class OfferingMaster(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    season = models.ForeignKey(SeasonMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name='offerings')
    title = models.CharField(max_length=200)
    tamil_title = models.CharField(max_length=200, blank=True)
    coupon_code = models.CharField(max_length=30, db_index=True)
    discount_type = models.CharField(max_length=20, choices=DiscountType.choices, default=DiscountType.PERCENTAGE)
    discount_value = models.DecimalField(max_digits=8, decimal_places=2, default=20.00)
    discount_label = models.CharField(max_length=50, default='20% OFF')
    min_order_value = models.DecimalField(max_digits=10, decimal_places=2, default=499.00)
    target_link = models.CharField(max_length=300, default='https://kovaifresh.com/products?today_deal=true')
    whatsapp_template = models.TextField(blank=True, help_text="Template with {name}, {coupon}, {discount}, {link}")
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', '-created_at']

    def __str__(self):
        return f"{self.title} - Code: {self.coupon_code}"

