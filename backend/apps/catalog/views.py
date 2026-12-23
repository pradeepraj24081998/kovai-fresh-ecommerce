from rest_framework import viewsets, permissions, filters, status
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import F, Q
from .models import Category, Brand, Product, ProductVariant
from .serializers import (
    CategoryRecursiveSerializer,
    CategorySimpleSerializer,
    BrandSerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    ProductVariantSerializer
)
from .services import CatalogService
from apps.accounts.permissions import IsAdminOrStaff

class CategoryViewSet(viewsets.ModelViewSet):
    lookup_field = 'slug'

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated and self.request.user.is_staff:
            return Category.objects.all()
        return Category.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'tree']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

    def get_serializer_class(self):
        if self.action == 'tree':
            return CategoryRecursiveSerializer
        return CategorySimpleSerializer

    @action(detail=False, methods=['get'])
    def tree(self, request):
        root_categories = Category.objects.filter(parent__isnull=True, is_active=True).prefetch_related('children')
        serializer = CategoryRecursiveSerializer(root_categories, many=True)
        return Response(serializer.data)

class BrandViewSet(viewsets.ModelViewSet):
    serializer_class = BrandSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated and self.request.user.is_staff:
            return Brand.objects.all()
        return Brand.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

class CatalogPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class ProductViewSet(viewsets.ModelViewSet):
    lookup_field = 'slug'
    pagination_class = CatalogPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = [
        'category__slug', 'brand__slug',
        'is_featured', 'is_best_seller', 'is_today_deal', 'is_flash_deal', 'is_active',
    ]
    search_fields = ['name', 'tamil_name', 'short_description', 'sku', 'barcode', 'brand__name']
    ordering_fields = ['name', 'selling_price', 'mrp', 'stock_quantity', 'rating', 'created_at', 'discount_percentage']
    ordering = ['-created_at']

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'suggestions', 'home_curations', 'recommendations']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

    def get_queryset(self):
        qs = Product.objects.select_related('category', 'brand').prefetch_related('variants', 'images')
        if not (self.request.user and self.request.user.is_authenticated and self.request.user.is_staff):
            qs = qs.filter(is_active=True)
        
        # Faceted min/max price, discount, and stock filters
        min_price = self.request.query_params.get('min_price')
        max_price = self.request.query_params.get('max_price')
        min_discount = self.request.query_params.get('min_discount')
        in_stock_only = self.request.query_params.get('in_stock')
        low_stock_only = self.request.query_params.get('low_stock')

        if min_price:
            qs = qs.filter(selling_price__gte=min_price)
        if max_price:
            qs = qs.filter(selling_price__lte=max_price)
        if min_discount:
            qs = qs.filter(discount_percentage__gte=min_discount)
        if in_stock_only and in_stock_only.lower() in ['true', '1']:
            qs = qs.filter(stock_quantity__gt=0)
        if low_stock_only and low_stock_only.lower() in ['true', '1']:
            qs = qs.filter(stock_quantity__lte=F('min_stock_level'))

        return qs

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsAdminOrStaff])
    def summary(self, request):
        base_qs = Product.objects.all()
        return Response({
            'total': base_qs.count(),
            'flash_deals': base_qs.filter(is_flash_deal=True).count(),
            'low_stock': base_qs.filter(stock_quantity__lte=F('min_stock_level')).count(),
            'drafts': base_qs.filter(is_active=False).count(),
        })

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ProductDetailSerializer
        return ProductListSerializer

    @action(detail=False, methods=['get'])
    def suggestions(self, request):
        q = request.query_params.get('q', '').strip()
        data = CatalogService.get_search_suggestions(q)
        return Response(data)

    @action(detail=False, methods=['get'])
    def home_curations(self, request):
        curations = CatalogService.get_home_curations()
        result = {}
        for key, qs in curations.items():
            result[key] = ProductListSerializer(qs, many=True).data
        return Response(result)

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        queryset = self.filter_queryset(self.get_queryset())
        obj = queryset.filter(slug=lookup).first()
        if not obj:
            import uuid
            try:
                uuid.UUID(str(lookup))
                obj = queryset.filter(id=lookup).first()
            except (ValueError, AttributeError, TypeError):
                pass
        if not obj:
            from django.http import Http404
            raise Http404("Product not found")
        self.check_object_permissions(self.request, obj)
        return obj

    @action(detail=True, methods=['patch', 'post'], url_path='flash-deal')
    def toggle_flash_deal(self, request, slug=None):
        product = self.get_object()
        if 'is_flash_deal' in request.data:
            product.is_flash_deal = bool(request.data.get('is_flash_deal'))
        else:
            product.is_flash_deal = not product.is_flash_deal

        if 'flash_deal_end' in request.data:
            val = request.data.get('flash_deal_end')
            product.flash_deal_end = val if val else None

        if 'selling_price' in request.data and request.data.get('selling_price') is not None:
            try:
                from decimal import Decimal
                product.selling_price = Decimal(str(request.data.get('selling_price')))
            except Exception:
                pass

        product.save()
        return Response(ProductListSerializer(product).data)

    @action(detail=True, methods=['get'])
    def recommendations(self, request, slug=None):
        product = self.get_object()
        recommended = CatalogService.get_recommended_products(product.id)
        serializer = ProductListSerializer(recommended, many=True)
        return Response(serializer.data)
