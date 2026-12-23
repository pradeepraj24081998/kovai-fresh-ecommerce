from django.urls import path
from .views import DashboardSummaryView, ExportSalesReportCSV, ExportInventoryReportCSV

urlpatterns = [
    path('dashboard/', DashboardSummaryView.as_view(), name='reports-dashboard'),
    path('export/sales/', ExportSalesReportCSV.as_view(), name='export-sales-csv'),
    path('export/inventory/', ExportInventoryReportCSV.as_view(), name='export-inventory-csv'),
]
