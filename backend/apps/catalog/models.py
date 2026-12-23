from django.db import models
from django.utils.text import slugify
import uuid

class Category(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    tamil_name = models.CharField(max_length=150, blank=True)
    slug = models.SlugField(max_length=180, unique=True)
    parent = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='children'
    )
    image = models.ImageField(upload_to='categories/', blank=True, null=True)
    icon_name = models.CharField(max_length=50, blank=True, default='ShoppingBag')
    display_order = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.parent.name} > {self.name}" if self.parent else self.name

class Brand(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    logo = models.ImageField(upload_to='brands/', blank=True, null=True)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

class UnitChoices(models.TextChoices):
    KG = 'kg', 'Kilogram (kg)'
    G = 'g', 'Gram (g)'
    L = 'l', 'Litre (l)'
    ML = 'ml', 'Millilitre (ml)'
    PCS = 'pcs', 'Pieces (pcs)'
    PACK = 'pack', 'Pack'
    BUNCH = 'bunch', 'Bunch'

class Product(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255, db_index=True)
    tamil_name = models.CharField(max_length=255, blank=True)
    slug = models.SlugField(max_length=280, unique=True, db_index=True)
    sku = models.CharField(max_length=60, unique=True, db_index=True)
    barcode = models.CharField(max_length=50, blank=True, null=True, db_index=True)
    
    short_description = models.CharField(max_length=300, blank=True)
    long_description = models.TextField(blank=True)
    
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name='products')
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True, related_name='products')
    
    unit = models.CharField(max_length=10, choices=UnitChoices.choices, default=UnitChoices.KG)
    weight_or_volume = models.CharField(max_length=50, default='1 kg')
    
    mrp = models.DecimalField(max_digits=10, decimal_places=2)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2, db_index=True)
    discount_percentage = models.PositiveIntegerField(default=0)
    gst_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=5.00)
    hsn_code = models.CharField(max_length=20, blank=True, default='1006')
    
    stock_quantity = models.PositiveIntegerField(default=0, db_index=True)
    min_stock_level = models.PositiveIntegerField(default=5)
    max_order_quantity = models.PositiveIntegerField(default=10)
    
    is_active = models.BooleanField(default=True, db_index=True)
    is_featured = models.BooleanField(default=False, db_index=True)
    is_best_seller = models.BooleanField(default=False, db_index=True)
    is_new_arrival = models.BooleanField(default=False, db_index=True)
    is_today_deal = models.BooleanField(default=False, db_index=True)
    is_flash_deal = models.BooleanField(default=False, db_index=True)
    flash_deal_end = models.DateTimeField(null=True, blank=True)
    
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=4.5)
    review_count = models.PositiveIntegerField(default=0)
    
    thumbnail_url = models.URLField(max_length=500, blank=True)
    
    seo_title = models.CharField(max_length=180, blank=True)
    seo_description = models.CharField(max_length=300, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        if self.mrp and self.selling_price and self.mrp > 0:
            if self.selling_price < self.mrp:
                self.discount_percentage = round(((self.mrp - self.selling_price) / self.mrp) * 100)
            else:
                self.discount_percentage = 0
        super().save(*args, **kwargs)

    @property
    def is_in_stock(self):
        return self.stock_quantity > 0

    @property
    def is_low_stock(self):
        return self.stock_quantity <= self.min_stock_level

    def __str__(self):
        return f"{self.name} ({self.weight_or_volume}) - ₹{self.selling_price}"

class ProductVariant(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    name = models.CharField(max_length=100)  # e.g., '1 KG', '5 KG', '10 KG'
    sku = models.CharField(max_length=60, unique=True)
    mrp = models.DecimalField(max_digits=10, decimal_places=2)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2)
    stock_quantity = models.PositiveIntegerField(default=0)
    is_default = models.BooleanField(default=False)

    class Meta:
        ordering = ['selling_price']

    def __str__(self):
        return f"{self.product.name} - {self.name} (₹{self.selling_price})"

class ProductImage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    image_url = models.URLField(max_length=500, blank=True)
    alt_text = models.CharField(max_length=200, blank=True)
    is_primary = models.BooleanField(default=False)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['-is_primary', 'display_order']

    def __str__(self):
        return f"Image for {self.product.name}"
