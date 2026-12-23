import csv
from django.http import HttpResponse
from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.authentication import JWTAuthentication
from .services import AnalyticsService
from apps.orders.models import Order
from apps.catalog.models import Product
from apps.accounts.permissions import IsAdminOrStaff

class DashboardSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]

    def get(self, request):
        data = AnalyticsService.get_dashboard_summary()
        return Response(data)

class BaseExportCSVView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]

    def initial(self, request, *args, **kwargs):
        # Support token query parameter for browser downloads
        token = request.query_params.get('token')
        if token and not request.user.is_authenticated:
            try:
                jwt_auth = JWTAuthentication()
                validated_token = jwt_auth.get_validated_token(token)
                user = jwt_auth.get_user(validated_token)
                request.user = user
            except Exception:
                pass
        super().initial(request, *args, **kwargs)

from django.utils import timezone

class ExportSalesReportCSV(BaseExportCSVView):
    def get(self, request):
        date_str = timezone.now().strftime('%Y-%m-%d')
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="kovai_fresh_sales_report_{date_str}.csv"'
        response.write('\ufeff')

        writer = csv.writer(response)
        writer.writerow(['Order Number', 'Date', 'Customer', 'Phone', 'Status', 'Payment Method', 'Payment Status', 'Subtotal', 'Tax', 'Discount', 'Total Amount'])

        orders = Order.objects.select_related('customer__user').all()[:500]
        for o in orders:
            writer.writerow([
                o.order_number,
                o.created_at.strftime('%Y-%m-%d %H:%M'),
                o.customer.user.full_name,
                o.customer.user.phone,
                o.status,
                o.payment_method,
                o.payment_status,
                o.subtotal,
                o.tax_amount,
                o.discount_amount,
                o.total_amount
            ])

        return response

class ExportInventoryReportCSV(BaseExportCSVView):
    def get(self, request):
        date_str = timezone.now().strftime('%Y-%m-%d')
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="kovai_fresh_inventory_report_{date_str}.csv"'
        response.write('\ufeff')

        writer = csv.writer(response)
        writer.writerow(['SKU', 'Product Name', 'Category', 'Unit', 'MRP', 'Selling Price', 'Current Stock', 'Min Stock Alert', 'Status'])

        products = Product.objects.select_related('category').all()
        for p in products:
            status_label = 'OUT_OF_STOCK' if p.stock_quantity == 0 else ('LOW_STOCK' if p.stock_quantity <= p.min_stock_level else 'IN_STOCK')
            writer.writerow([
                p.sku,
                p.name,
                p.category.name,
                p.unit,
                p.mrp,
                p.selling_price,
                p.stock_quantity,
                p.min_stock_level,
                status_label
            ])

        return response
