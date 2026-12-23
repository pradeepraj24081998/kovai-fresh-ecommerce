from django.db import models

class StoreSettings(models.Model):
    store_name = models.CharField(max_length=150, default='Kovai Fresh Supermarket')
    tagline = models.CharField(max_length=255, default='Fresh Farm Groceries Delivered in 30 Mins')
    logo = models.ImageField(upload_to='store/', blank=True, null=True)
    support_phone = models.CharField(max_length=20, default='+91 98765 43210')
    support_email = models.EmailField(default='support@freshsupermarket.in')
    address = models.TextField(default='124, Avinashi Road, Peelamedu')
    city = models.CharField(max_length=100, default='Coimbatore')
    state = models.CharField(max_length=100, default='Tamil Nadu')
    pincode = models.CharField(max_length=10, default='641004')
    gstin = models.CharField(max_length=20, default='33AAAAA0000A1Z5')
    fssai_license = models.CharField(max_length=25, default='12423001000543')
    
    currency_symbol = models.CharField(max_length=5, default='₹')
    currency_code = models.CharField(max_length=5, default='INR')
    
    delivery_charge = models.DecimalField(max_digits=6, decimal_places=2, default=35.00)
    free_delivery_threshold = models.DecimalField(max_digits=8, decimal_places=2, default=499.00)
    min_order_amount = models.DecimalField(max_digits=8, decimal_places=2, default=99.00)
    default_tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=5.00)
    
    is_store_open = models.BooleanField(default=True)
    opening_time = models.TimeField(default='07:00')
    closing_time = models.TimeField(default='22:00')
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.pk = 1  # Singleton pattern
        super().save(*args, **kwargs)

    @classmethod
    def get_settings(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return f"{self.store_name} Settings"

class DeliveryZone(models.Model):
    name = models.CharField(max_length=100)
    min_distance_km = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    max_distance_km = models.DecimalField(max_digits=5, decimal_places=2, default=5.0)
    delivery_fee = models.DecimalField(max_digits=6, decimal_places=2, default=30.00)
    min_order_amount = models.DecimalField(max_digits=8, decimal_places=2, default=99.00)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.min_distance_km}-{self.max_distance_km} km) - ₹{self.delivery_fee}"
