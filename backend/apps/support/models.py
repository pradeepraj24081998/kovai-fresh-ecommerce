from django.db import models
from django.conf import settings
from apps.orders.models import Order
import uuid

class TicketStatus(models.TextChoices):
    OPEN = 'OPEN', 'Open'
    IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
    WAITING_CUSTOMER = 'WAITING_CUSTOMER', 'Waiting on Customer'
    RESOLVED = 'RESOLVED', 'Resolved'
    CLOSED = 'CLOSED', 'Closed'

class TicketCategory(models.TextChoices):
    ORDER_ISSUE = 'ORDER_ISSUE', 'Order Related'
    PAYMENT_ISSUE = 'PAYMENT_ISSUE', 'Payment / Refund'
    DELIVERY_ISSUE = 'DELIVERY_ISSUE', 'Delivery Issue'
    PRODUCT_QUALITY = 'PRODUCT_QUALITY', 'Product Quality / Freshness'
    OTHER = 'OTHER', 'Other Enquiry'

class SupportTicket(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket_number = models.CharField(max_length=30, unique=True, db_index=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='tickets')
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name='tickets')
    category = models.CharField(max_length=30, choices=TicketCategory.choices, default=TicketCategory.ORDER_ISSUE)
    subject = models.CharField(max_length=200)
    status = models.CharField(max_length=25, choices=TicketStatus.choices, default=TicketStatus.OPEN, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.ticket_number:
            self.ticket_number = f"TCK-{str(uuid.uuid4().hex[:8]).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"#{self.ticket_number}: {self.subject} ({self.status})"

class TicketMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket = models.ForeignKey(SupportTicket, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    message = models.TextField()
    is_staff_reply = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

class ReturnRefundRequest(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='return_requests')
    reason = models.TextField()
    status = models.CharField(max_length=30, choices=[
        ('REQUESTED', 'Requested'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('PICKUP_SCHEDULED', 'Pickup Scheduled'),
        ('RECEIVED', 'Received'),
        ('REFUNDED', 'Refunded')
    ], default='REQUESTED')
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)
