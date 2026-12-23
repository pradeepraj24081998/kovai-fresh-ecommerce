from rest_framework import serializers
from .models import Supplier, StockBatch, InventoryTransaction, PurchaseOrder

class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = '__all__'

class StockBatchSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    supplier_name = serializers.CharField(source='supplier.name', read_only=True, default='')

    class Meta:
        model = StockBatch
        fields = ['id', 'product', 'product_name', 'batch_number', 'supplier', 'supplier_name', 'cost_price', 'quantity', 'manufacturing_date', 'expiry_date', 'created_at']

class InventoryTransactionSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    performed_by_email = serializers.EmailField(source='performed_by.email', read_only=True, default='')

    class Meta:
        model = InventoryTransaction
        fields = [
            'id', 'product', 'product_name', 'batch', 'transaction_type',
            'quantity_change', 'stock_before', 'stock_after', 'reference_id',
            'performed_by', 'performed_by_email', 'notes', 'created_at'
        ]
        read_only_fields = ['id', 'stock_before', 'stock_after', 'created_at']

class StockAdjustmentSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    quantity_change = serializers.IntegerField()
    transaction_type = serializers.ChoiceField(choices=['OPENING', 'PURCHASE', 'SALE', 'DAMAGE', 'EXPIRED', 'RETURN', 'ADJUSTMENT'])
    reference_id = serializers.CharField(required=False, default='')
    notes = serializers.CharField(required=False, default='')
    batch_id = serializers.UUIDField(required=False, allow_null=True)

class PurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    created_by_email = serializers.EmailField(source='created_by.email', read_only=True, default='')

    class Meta:
        model = PurchaseOrder
        fields = ['id', 'po_number', 'supplier', 'supplier_name', 'status', 'total_amount', 'expected_delivery', 'created_by', 'created_by_email', 'created_at', 'updated_at']
