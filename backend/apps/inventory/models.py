from django.db import models
from django.conf import settings
from apps.catalog.models import Product
import uuid

class Supplier(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=150, blank=True)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True)
    gstin = models.CharField(max_length=25, blank=True)
    address = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class StockBatch(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='batches')
    batch_number = models.CharField(max_length=80, db_index=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name='batches')
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    quantity = models.PositiveIntegerField(default=0)
    manufacturing_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Stock batches'
        ordering = ['expiry_date', '-created_at']

    def __str__(self):
        return f"{self.product.name} - Batch {self.batch_number} (Exp: {self.expiry_date})"

class TransactionType(models.TextChoices):
    OPENING = 'OPENING', 'Opening Stock'
    PURCHASE = 'PURCHASE', 'Purchase Receipt'
    SALE = 'SALE', 'Customer Order Sale'
    DAMAGE = 'DAMAGE', 'Damaged Stock'
    EXPIRED = 'EXPIRED', 'Expired Stock'
    RETURN = 'RETURN', 'Customer Return'
    ADJUSTMENT = 'ADJUSTMENT', 'Audit / Manual Adjustment'

class InventoryTransaction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='inventory_ledger')
    batch = models.ForeignKey(StockBatch, on_delete=models.SET_NULL, null=True, blank=True)
    transaction_type = models.CharField(max_length=25, choices=TransactionType.choices, db_index=True)
    quantity_change = models.IntegerField(help_text="Positive for addition, negative for deduction")
    stock_before = models.PositiveIntegerField()
    stock_after = models.PositiveIntegerField()
    reference_id = models.CharField(max_length=120, blank=True, db_index=True, help_text="Order ID, PO ID, or audit ref")
    performed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.product.name}: {self.transaction_type} ({self.quantity_change:+d}) -> Stock: {self.stock_after}"

class PurchaseOrderStatus(models.TextChoices):
    DRAFT = 'DRAFT', 'Draft'
    SENT = 'SENT', 'Sent to Supplier'
    CONFIRMED = 'CONFIRMED', 'Confirmed'
    PARTIALLY_RECEIVED = 'PARTIALLY_RECEIVED', 'Partially Received'
    RECEIVED = 'RECEIVED', 'Received / In Stock'
    CLOSED = 'CLOSED', 'Closed'

class PurchaseOrder(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    po_number = models.CharField(max_length=60, unique=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name='purchase_orders')
    status = models.CharField(max_length=25, choices=PurchaseOrderStatus.choices, default=PurchaseOrderStatus.DRAFT)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    expected_delivery = models.DateField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"PO #{self.po_number} - {self.supplier.name} ({self.status})"
