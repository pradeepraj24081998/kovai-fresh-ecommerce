from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from apps.catalog.models import Product
from apps.orders.models import Order, OrderStatus
import uuid

class Review(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=150, blank=True)
    comment = models.TextField()
    is_verified_purchase = models.BooleanField(default=False)
    is_approved = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ('product', 'user')

    def save(self, *args, **kwargs):
        # Auto-detect verified purchase
        if not self.is_verified_purchase:
            has_bought = Order.objects.filter(
                customer__user=self.user,
                items__product=self.product,
                status=OrderStatus.DELIVERED
            ).exists()
            self.is_verified_purchase = has_bought
        super().save(*args, **kwargs)

        # Update product aggregated rating
        approved_reviews = Review.objects.filter(product=self.product, is_approved=True)
        count = approved_reviews.count()
        if count > 0:
            avg = approved_reviews.aggregate(models.Avg('rating'))['rating__avg']
            self.product.rating = round(avg, 2)
            self.product.review_count = count
            self.product.save(update_fields=['rating', 'review_count'])

    def __str__(self):
        return f"{self.user.email} - {self.product.name} ({self.rating}★)"
