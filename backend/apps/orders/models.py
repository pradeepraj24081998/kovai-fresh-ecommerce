from django.db import models
from django.conf import settings
from decimal import Decimal
from apps.customers.models import CustomerProfile, Address
from apps.catalog.models import Product
from apps.delivery.models import DeliverySlot
import uuid
import datetime

class OrderStatus(models.TextChoices):
    PLACED = 'PLACED', 'Order Placed'
    PAYMENT_PENDING = 'PAYMENT_PENDING', 'Payment Pending'
    CONFIRMED = 'CONFIRMED', 'Order Confirmed'
    PROCESSING = 'PROCESSING', 'Processing'
    PICKING = 'PICKING', 'Items Picking'
    PACKED = 'PACKED', 'Order Packed'
    READY_FOR_DELIVERY = 'READY_FOR_DELIVERY', 'Ready for Delivery'
    ASSIGNED = 'ASSIGNED', 'Driver Assigned'
    OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY', 'Out for Delivery'
    DELIVERED = 'DELIVERED', 'Delivered'
    CANCELLED = 'CANCELLED', 'Cancelled'
    RETURN_REQUESTED = 'RETURN_REQUESTED', 'Return Requested'
    RETURNED = 'RETURNED', 'Returned'
    REFUNDED = 'REFUNDED', 'Refunded'

class PaymentStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    PAID = 'PAID', 'Paid'
    FAILED = 'FAILED', 'Failed'
    REFUNDED = 'REFUNDED', 'Refunded'

class PaymentMethod(models.TextChoices):
    COD = 'COD', 'Cash on Delivery (COD)'
    RAZORPAY_UPI = 'RAZORPAY_UPI', 'UPI (Google Pay, PhonePe, Paytm)'
    RAZORPAY_CARD = 'RAZORPAY_CARD', 'Credit / Debit Card'
    RAZORPAY_NETBANKING = 'RAZORPAY_NETBANKING', 'Net Banking'
    WALLET = 'WALLET', 'Store Wallet'

class Order(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order_number = models.CharField(max_length=40, unique=True, db_index=True)
    customer = models.ForeignKey(CustomerProfile, on_delete=models.PROTECT, related_name='orders')
    
    status = models.CharField(max_length=30, choices=OrderStatus.choices, default=OrderStatus.PLACED, db_index=True)
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING, db_index=True)
    payment_method = models.CharField(max_length=30, choices=PaymentMethod.choices, default=PaymentMethod.COD)
    
    shipping_address = models.ForeignKey(Address, on_delete=models.PROTECT, related_name='orders')
    delivery_slot = models.ForeignKey(DeliverySlot, on_delete=models.PROTECT, related_name='orders')
    delivery_date = models.DateField(db_index=True)
    
    delivery_otp = models.CharField(max_length=10, help_text="4-digit secure OTP given to customer")
    
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    delivery_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    tax_amount = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    discount_amount = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    coupon_code = models.CharField(max_length=30, blank=True)
    special_instructions = models.TextField(blank=True)
    invoice_number = models.CharField(max_length=50, blank=True, unique=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.order_number:
            date_part = datetime.datetime.now().strftime('%Y%m%d')
            rand_part = str(uuid.uuid4().hex[:6]).upper()
            self.order_number = f"ORD-{date_part}-{rand_part}"
        if not self.invoice_number and self.status not in [OrderStatus.CANCELLED, OrderStatus.PAYMENT_PENDING]:
            date_part = datetime.datetime.now().strftime('%Y%m')
            self.invoice_number = f"INV-{date_part}-{str(uuid.uuid4().hex[:6]).upper()}"
        super().save(*args, **kwargs)

    def add_timeline_entry(self, status, notes='', user=None):
        OrderStatusHistory.objects.create(
            order=self,
            status=status,
            notes=notes,
            created_by=user
        )

    def mark_as_delivered(self, user=None):
        self.status = OrderStatus.DELIVERED
        if self.payment_method == PaymentMethod.COD:
            self.payment_status = PaymentStatus.PAID
        self.save(update_fields=['status', 'payment_status', 'updated_at'])
        self.add_timeline_entry(OrderStatus.DELIVERED, "Delivered successfully with OTP verification", user)
        
        # Award loyalty points
        from apps.promotions.services import PromotionService
        PromotionService.award_purchase_points(self.customer.user, self.total_amount)

    def cancel_order(self, reason='Cancelled by customer', user=None):
        if self.status in [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED]:
            raise ValueError("Cannot cancel order once it is out for delivery or delivered.")
        self.status = OrderStatus.CANCELLED
        self.save(update_fields=['status', 'updated_at'])
        self.add_timeline_entry(OrderStatus.CANCELLED, reason, user)

        # Restore inventory
        from apps.inventory.services import InventoryService
        InventoryService.restore_order_stock(self, user=user, reason=reason)

    def __str__(self):
        return f"Order #{self.order_number} ({self.status}) - ₹{self.total_amount}"

class OrderItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    product_name = models.CharField(max_length=255)
    variant_name = models.CharField(max_length=100, blank=True)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=5.00)
    tax_amount = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    hsn_code = models.CharField(max_length=20, blank=True, default='1006')

    def __str__(self):
        return f"{self.quantity}x {self.product_name} in #{self.order.order_number}"

class OrderStatusHistory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='timeline')
    status = models.CharField(max_length=30, choices=OrderStatus.choices)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Order #{self.order.order_number} -> {self.status} on {self.created_at}"
