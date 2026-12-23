from django.db import models
from django.conf import settings
from decimal import Decimal
from apps.catalog.models import Product, ProductVariant
from apps.promotions.models import Coupon
from apps.delivery.models import DeliverySlot
from apps.settings_app.models import StoreSettings
import uuid

class Cart(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='carts'
    )
    session_key = models.CharField(max_length=64, blank=True, db_index=True)
    coupon = models.ForeignKey(Coupon, on_delete=models.SET_NULL, null=True, blank=True)
    delivery_slot = models.ForeignKey(DeliverySlot, on_delete=models.SET_NULL, null=True, blank=True)
    delivery_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    @property
    def subtotal(self):
        total = sum(item.total_price for item in self.items.all())
        return round(Decimal(total), 2)

    @property
    def item_count(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def delivery_fee(self):
        settings_obj = StoreSettings.get_settings()
        if self.subtotal >= settings_obj.free_delivery_threshold:
            return Decimal('0.00')
        return settings_obj.delivery_charge

    @property
    def discount_amount(self):
        if not self.coupon:
            return Decimal('0.00')
        return Decimal(str(self.coupon.calculate_discount(self.subtotal, self.delivery_fee)))

    @property
    def tax_amount(self):
        # Tax included in MRP or itemized
        tax = sum(item.tax_amount for item in self.items.all())
        return round(Decimal(tax), 2)

    @property
    def grand_total(self):
        total = max(Decimal('0.00'), self.subtotal + self.delivery_fee - self.discount_amount)
        return round(total, 2)

    def __str__(self):
        owner = self.user.email if self.user else f"Guest ({self.session_key[:8]})"
        return f"Cart ({owner}) - {self.item_count} items - ₹{self.grand_total}"

class CartItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('cart', 'product', 'variant')

    @property
    def total_price(self):
        return self.quantity * self.unit_price

    @property
    def tax_amount(self):
        # GST calculation based on product gst_percentage
        rate = self.product.gst_percentage or Decimal('5.00')
        return (self.total_price * rate) / Decimal('100.00')

    @property
    def is_in_stock(self):
        available = self.variant.stock_quantity if self.variant else self.product.stock_quantity
        return available >= self.quantity

    def __str__(self):
        name = self.variant.name if self.variant else self.product.name
        return f"{self.quantity}x {name} @ ₹{self.unit_price}"
