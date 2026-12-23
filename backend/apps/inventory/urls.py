from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    SupplierViewSet,
    StockBatchViewSet,
    InventoryTransactionViewSet,
    StockAdjustmentView,
    PurchaseOrderViewSet
)

router = DefaultRouter()
router.register(r'suppliers', SupplierViewSet, basename='supplier')
router.register(r'batches', StockBatchViewSet, basename='stock-batch')
router.register(r'ledger', InventoryTransactionViewSet, basename='inventory-ledger')
router.register(r'purchase-orders', PurchaseOrderViewSet, basename='purchase-order')

urlpatterns = [
    path('adjust/', StockAdjustmentView.as_view(), name='stock-adjustment'),
    path('', include(router.urls)),
]
