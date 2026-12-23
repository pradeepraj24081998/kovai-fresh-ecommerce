from rest_framework import serializers
from .models import Category, Brand, Product, ProductVariant, ProductImage

class CategoryRecursiveSerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'tamil_name', 'slug', 'parent', 'image', 'icon_name', 'is_featured', 'children']

    def get_children(self, obj):
        children = obj.children.filter(is_active=True)
        return CategoryRecursiveSerializer(children, many=True).data

class CategorySimpleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'tamil_name', 'slug', 'parent', 'image', 'icon_name', 'is_featured', 'is_active']

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'logo', 'is_featured', 'is_active']

class ProductImageSerializer(serializers.ModelSerializer):
    display_src = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'image_url', 'display_src', 'alt_text', 'is_primary', 'display_order']

    def get_display_src(self, obj):
        if obj.image:
            return obj.image.url
        return obj.image_url

class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ['id', 'name', 'sku', 'mrp', 'selling_price', 'stock_quantity', 'is_default']

class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True, default='')
    primary_image = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'tamil_name', 'slug', 'sku', 'barcode',
            'short_description', 'category', 'category_name',
            'brand', 'brand_name', 'unit', 'weight_or_volume',
            'mrp', 'selling_price', 'discount_percentage', 'gst_percentage',
            'stock_quantity', 'is_in_stock', 'is_low_stock',
            'is_active', 'is_featured', 'is_best_seller', 'is_new_arrival',
            'is_today_deal', 'is_flash_deal', 'flash_deal_end',
            'rating', 'review_count', 'thumbnail_url', 'min_stock_level', 'primary_image', 'variants'
        ]
        extra_kwargs = {
            'slug': {'required': False},
            'sku': {'required': False},
            'category': {'required': False},
            'brand': {'required': False, 'allow_null': True},
        }

    def get_primary_image(self, obj):
        if obj.thumbnail_url:
            return obj.thumbnail_url
        img = obj.images.filter(is_primary=True).first() or obj.images.first()
        if img:
            return img.image.url if img.image else img.image_url
        return ''

class ProductDetailSerializer(ProductListSerializer):
    category = CategorySimpleSerializer(read_only=True)
    brand = BrandSerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + ['long_description', 'images', 'hsn_code', 'min_stock_level', 'max_order_quantity', 'seo_title', 'seo_description']
