from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone
from .models import Order, OrderItem, OrderStatus, PaymentStatus, OrderStatusHistory
from apps.cart.models import Cart
from apps.delivery.models import DeliverySlot
from apps.delivery.services import DeliveryService
from apps.inventory.services import InventoryService
from apps.promotions.services import PromotionService
from apps.customers.models import Address

class OrderService:
    @staticmethod
    @transaction.atomic
    def create_order_from_cart(user, cart_id, address_id, slot_id, delivery_date, payment_method, special_instructions=''):
        cart = Cart.objects.select_for_update().get(id=cart_id)
        if not cart.items.exists():
            raise ValidationError("Cannot place order with an empty cart.")

        # Enforce store minimum order amount configuration
        from apps.settings_app.models import StoreSettings
        store_settings = StoreSettings.get_settings()
        if cart.subtotal < store_settings.min_order_amount:
            raise ValidationError(
                f"Minimum supermarket order amount of ₹{store_settings.min_order_amount} required to place an order. (Current subtotal is ₹{cart.subtotal})"
            )

        # Validate address
        try:
            shipping_address = Address.objects.get(id=address_id, customer__user=user)
        except Address.DoesNotExist:
            raise ValidationError("Invalid delivery address selected.")

        # Validate slot
        try:
            slot = DeliverySlot.objects.get(id=slot_id, is_active=True)
        except DeliverySlot.DoesNotExist:
            raise ValidationError("Invalid or inactive delivery slot.")

        # Validate slot capacity
        booked_in_slot = Order.objects.filter(
            delivery_date=delivery_date,
            delivery_slot=slot
        ).exclude(status=OrderStatus.CANCELLED).count()

        if booked_in_slot >= slot.max_orders_per_day:
            raise ValidationError("Selected delivery slot is full for this date. Please choose another time slot.")

        # Generate secure delivery OTP
        delivery_otp = DeliveryService.generate_delivery_otp()

        # Calculate totals
        subtotal = cart.subtotal
        delivery_fee = cart.delivery_fee
        discount_amount = cart.discount_amount
        tax_amount = cart.tax_amount
        total_amount = cart.grand_total

        customer_profile = user.customer_profile

        # Create Order
        order = Order.objects.create(
            customer=customer_profile,
            status=OrderStatus.PLACED,
            payment_status=PaymentStatus.PENDING,
            payment_method=payment_method,
            shipping_address=shipping_address,
            delivery_slot=slot,
            delivery_date=delivery_date,
            delivery_otp=delivery_otp,
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            tax_amount=tax_amount,
            discount_amount=discount_amount,
            total_amount=total_amount,
            coupon_code=cart.coupon.code if cart.coupon else '',
            special_instructions=special_instructions
        )

        # Create OrderItems and deduct inventory atomically
        for item in cart.items.all():
            prod = item.product
            var_name = item.variant.name if item.variant else ''
            
            OrderItem.objects.create(
                order=order,
                product=prod,
                product_name=prod.name,
                variant_name=var_name,
                unit_price=item.unit_price,
                quantity=item.quantity,
                tax_rate=prod.gst_percentage or 5.0,
                tax_amount=item.tax_amount,
                total_price=item.total_price,
                hsn_code=prod.hsn_code or '1006'
            )

        # Deduct inventory using ledger
        InventoryService.deduct_order_stock(order, user=user)

        # Record coupon usage if coupon applied
        if cart.coupon:
            PromotionService.record_coupon_usage(
                coupon_id=cart.coupon.id,
                user=user,
                order_id=order.order_number,
                discount_applied=discount_amount
            )

        # Create initial timeline entry
        order.add_timeline_entry(
            OrderStatus.PLACED,
            notes=f"Order placed successfully with payment method {payment_method}.",
            user=user
        )

        # Clear cart items
        cart.items.all().delete()
        cart.coupon = None
        cart.save(update_fields=['coupon'])

        return order
