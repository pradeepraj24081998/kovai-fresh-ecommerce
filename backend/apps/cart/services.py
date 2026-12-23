from django.core.exceptions import ValidationError
from .models import Cart, CartItem
from apps.catalog.models import Product, ProductVariant
from apps.promotions.models import Coupon

class CartService:
    @staticmethod
    def get_or_create_cart(user=None, session_key=None):
        if user and user.is_authenticated:
            cart = Cart.objects.filter(user=user).first()
            if not cart:
                cart = Cart.objects.create(user=user)
            # If there's an existing guest cart with session_key, merge it
            if session_key:
                guest_cart = Cart.objects.filter(session_key=session_key, user__isnull=True).first()
                if guest_cart:
                    CartService.merge_carts(guest_cart, cart)
            return cart
        elif session_key:
            cart, _ = Cart.objects.get_or_create(session_key=session_key, user__isnull=True)
            return cart
        raise ValidationError("Either authenticated user or session_key must be provided to get cart.")

    @staticmethod
    def merge_carts(source_cart, target_cart):
        for item in source_cart.items.all():
            target_item = target_cart.items.filter(product=item.product, variant=item.variant).first()
            if target_item:
                target_item.quantity += item.quantity
                target_item.save()
            else:
                item.cart = target_cart
                item.save()
        source_cart.delete()

    @staticmethod
    def add_to_cart(cart, product_id, quantity=1, variant_id=None):
        product = Product.objects.get(id=product_id)
        variant = None
        unit_price = product.selling_price

        if variant_id:
            variant = ProductVariant.objects.get(id=variant_id, product=product)
            unit_price = variant.selling_price

        # Check stock availability
        available_stock = variant.stock_quantity if variant else product.stock_quantity
        if available_stock < quantity:
            raise ValidationError(f"Only {available_stock} units available in stock.")

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            variant=variant,
            defaults={'quantity': quantity, 'unit_price': unit_price}
        )
        if not created:
            new_qty = item.quantity + quantity
            if new_qty > product.max_order_quantity:
                raise ValidationError(f"Maximum order quantity limit is {product.max_order_quantity} per order.")
            if new_qty > available_stock:
                raise ValidationError(f"Cannot add {quantity} more. Only {available_stock} available.")
            item.quantity = new_qty
            item.unit_price = unit_price
            item.save()

        return item

    @staticmethod
    def update_quantity(cart, item_id, quantity):
        try:
            item = cart.items.get(id=item_id)
        except CartItem.DoesNotExist:
            raise ValidationError("Item not found in cart.")

        if quantity <= 0:
            item.delete()
            return None

        available_stock = item.variant.stock_quantity if item.variant else item.product.stock_quantity
        if quantity > available_stock:
            raise ValidationError(f"Only {available_stock} units available.")
        if quantity > item.product.max_order_quantity:
            raise ValidationError(f"Max order quantity limit is {item.product.max_order_quantity}.")

        item.quantity = quantity
        item.save()
        return item
