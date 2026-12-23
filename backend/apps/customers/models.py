from django.db import models
from django.conf import settings
import uuid

class CustomerProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='customer_profile')
    wallet_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    loyalty_points = models.PositiveIntegerField(default=0)
    preferred_language = models.CharField(max_length=10, default='en')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Customer {self.user.email} (Wallet: ₹{self.wallet_balance}, Points: {self.loyalty_points})"

class AddressType(models.TextChoices):
    HOME = 'HOME', 'Home'
    WORK = 'WORK', 'Work'
    OTHER = 'OTHER', 'Other'

class Address(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(CustomerProfile, on_delete=models.CASCADE, related_name='addresses')
    type = models.CharField(max_length=20, choices=AddressType.choices, default=AddressType.HOME)
    is_default = models.BooleanField(default=False)
    recipient_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=15)
    house_flat_no = models.CharField(max_length=100)
    apartment_road = models.CharField(max_length=255)
    landmark = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100, default='Chennai')
    state = models.CharField(max_length=100, default='Tamil Nadu')
    pincode = models.CharField(max_length=10, db_index=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-is_default', '-created_at']

    def save(self, *args, **kwargs):
        if self.is_default:
            Address.objects.filter(customer=self.customer).exclude(id=self.id).update(is_default=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.recipient_name} - {self.house_flat_no}, {self.apartment_road}, {self.city} ({self.pincode})"
