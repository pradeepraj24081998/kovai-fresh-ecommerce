from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters
from django.core.exceptions import ValidationError
from .models import Supplier, StockBatch, InventoryTransaction, PurchaseOrder
from .serializers import (
    SupplierSerializer,
    StockBatchSerializer,
    InventoryTransactionSerializer,
    StockAdjustmentSerializer,
    PurchaseOrderSerializer
)
from .services import InventoryService
from apps.accounts.permissions import IsAdminOrStaff

class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]
    search_fields = ['name', 'phone', 'email', 'gstin']

class StockBatchViewSet(viewsets.ModelViewSet):
    queryset = StockBatch.objects.select_related('product', 'supplier').all()
    serializer_class = StockBatchSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]
    filterset_fields = ['product', 'supplier']
    search_fields = ['batch_number', 'product__name']

class InventoryTransactionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = InventoryTransaction.objects.select_related('product', 'performed_by').all()
    serializer_class = InventoryTransactionSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['transaction_type', 'product']
    search_fields = ['reference_id', 'product__name', 'notes']
    ordering = ['-created_at']

class StockAdjustmentView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]

    def post(self, request):
        serializer = StockAdjustmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            ledger_entry = InventoryService.adjust_stock(
                product_id=data['product_id'],
                quantity_change=data['quantity_change'],
                transaction_type=data['transaction_type'],
                reference_id=data.get('reference_id', ''),
                performed_by=request.user,
                notes=data.get('notes', ''),
                batch_id=data.get('batch_id')
            )
            return Response(InventoryTransactionSerializer(ledger_entry).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrder.objects.select_related('supplier', 'created_by').all()
    serializer_class = PurchaseOrderSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]
    filterset_fields = ['status', 'supplier']
    search_fields = ['po_number', 'supplier__name']
