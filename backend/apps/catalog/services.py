from django.db.models import Q, F
from django.utils import timezone
from .models import Product, Category

class CatalogService:
    @staticmethod
    def get_search_suggestions(query, limit=8):
        if not query or len(query) < 2:
            return {'products': [], 'categories': [], 'brands': []}
        
        products = Product.objects.filter(
            Q(name__icontains=query) | Q(tamil_name__icontains=query) | Q(sku__icontains=query),
            is_active=True
        ).values('id', 'name', 'tamil_name', 'slug', 'selling_price', 'thumbnail_url')[:limit]

        categories = Category.objects.filter(
            Q(name__icontains=query) | Q(tamil_name__icontains=query),
            is_active=True
        ).values('id', 'name', 'tamil_name', 'slug')[:4]

        return {
            'products': list(products),
            'categories': list(categories),
        }

    @staticmethod
    def get_recommended_products(product_id, limit=6):
        try:
            target = Product.objects.get(id=product_id)
            similar = Product.objects.filter(
                category=target.category,
                is_active=True
            ).exclude(id=target.id)[:limit]
            return similar
        except Product.DoesNotExist:
            return Product.objects.filter(is_featured=True, is_active=True)[:limit]

    @staticmethod
    def get_home_curations():
        return {
            'flash_deals': Product.objects.filter(is_flash_deal=True, is_active=True).filter(
                Q(flash_deal_end__isnull=True) | Q(flash_deal_end__gt=timezone.now())
            )[:10],
            'best_sellers': Product.objects.filter(is_best_seller=True, is_active=True)[:10],
            'today_deals': Product.objects.filter(is_today_deal=True, is_active=True)[:10],
            'featured': Product.objects.filter(is_featured=True, is_active=True)[:10],
            'new_arrivals': Product.objects.filter(is_new_arrival=True, is_active=True)[:10],
        }
