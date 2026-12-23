from django.db import transaction
from django.core.exceptions import ValidationError
from .models import InventoryTransaction, TransactionType, StockBatch
from apps.catalog.models import Product

class InventoryService:
    @staticmethod
    @transaction.atomic
    def adjust_stock(product_id, quantity_change, transaction_type, reference_id='', performed_by=None, notes='', batch_id=None):
        """
        Atomically updates product stock quantity and records a permanent ledger entry.
        quantity_change: positive (stock in) or negative (stock out)
        """
        product = Product.objects.select_for_update().get(id=product_id)
        stock_before = product.stock_quantity
        stock_after = stock_before + quantity_change

        if stock_after < 0:
            raise ValidationError(f"Insufficient stock for {product.name}. Available: {stock_before}, Requested deduction: {abs(quantity_change)}")

        product.stock_quantity = stock_after
        product.save(update_fields=['stock_quantity', 'updated_at'])

        batch = None
        if batch_id:
            batch = StockBatch.objects.filter(id=batch_id).first()
            if batch:
                batch.quantity = max(0, batch.quantity + quantity_change)
                batch.save(update_fields=['quantity'])

        ledger_entry = InventoryTransaction.objects.create(
            product=product,
            batch=batch,
            transaction_type=transaction_type,
            quantity_change=quantity_change,
            stock_before=stock_before,
            stock_after=stock_after,
            reference_id=reference_id,
            performed_by=performed_by,
            notes=notes
        )

        return ledger_entry

    @staticmethod
    @transaction.atomic
    def deduct_order_stock(order, user=None):
        """
        Deducts stock for all items in an order atomically.
        """
        for item in order.items.all():
            InventoryService.adjust_stock(
                product_id=item.product.id,
                quantity_change=-item.quantity,
                transaction_type=TransactionType.SALE,
                reference_id=str(order.order_number),
                performed_by=user,
                notes=f"Order #{order.order_number} checkout"
            )

    @staticmethod
    @transaction.atomic
    def restore_order_stock(order, user=None, reason="Order Cancelled"):
        """
        Restores stock if order is cancelled or refunded.
        """
        for item in order.items.all():
            InventoryService.adjust_stock(
                product_id=item.product.id,
                quantity_change=item.quantity,
                transaction_type=TransactionType.RETURN,
                reference_id=str(order.order_number),
                performed_by=user,
                notes=f"Order #{order.order_number} {reason}"
            )
