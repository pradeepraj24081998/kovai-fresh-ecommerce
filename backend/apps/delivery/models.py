from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid

class DeliverySlot(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100) # e.g. "Morning Slot (09:00 AM - 11:00 AM)"
    start_time = models.TimeField()
    end_time = models.TimeField()
    max_orders_per_day = models.PositiveIntegerField(default=25)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['display_order', 'start_time']

    def __str__(self):
        return f"{self.name} ({self.start_time.strftime('%I:%M %p')} - {self.end_time.strftime('%I:%M %p')})"

class DeliveryExecutive(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='delivery_profile')
    vehicle_type = models.CharField(max_length=50, default='Bike')
    vehicle_number = models.CharField(max_length=30, blank=True)
    is_available = models.BooleanField(default=True)
    current_latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    current_longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=4.8)
    total_completed_orders = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.full_name} ({self.vehicle_type} - {self.vehicle_number})"

class DeliveryAssignmentStatus(models.TextChoices):
    ASSIGNED = 'ASSIGNED', 'Assigned'
    ACCEPTED = 'ACCEPTED', 'Accepted by Executive'
    PICKED_UP = 'PICKED_UP', 'Picked Up'
    OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY', 'Out for Delivery'
    ARRIVED = 'ARRIVED', 'Arrived at Customer Location'
    DELIVERED = 'DELIVERED', 'Delivered'
    FAILED = 'FAILED', 'Delivery Failed'

class DeliveryAssignment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.OneToOneField('orders.Order', on_delete=models.CASCADE, related_name='delivery_assignment')
    executive = models.ForeignKey(DeliveryExecutive, on_delete=models.CASCADE, related_name='assignments')
    status = models.CharField(
        max_length=30,
        choices=DeliveryAssignmentStatus.choices,
        default=DeliveryAssignmentStatus.ASSIGNED,
        db_index=True
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    picked_up_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    cod_collected = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    otp_verified = models.BooleanField(default=False)

    class Meta:
        ordering = ['-assigned_at']

    def __str__(self):
        return f"Delivery for Order #{self.order.order_number} -> {self.executive.user.full_name} ({self.status})"
