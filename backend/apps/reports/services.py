from django.db.models import Sum, Count, Avg, F
from django.utils import timezone
from datetime import timedelta
from apps.orders.models import Order, OrderStatus, OrderItem
from apps.catalog.models import Product
from apps.customers.models import CustomerProfile
from apps.inventory.models import InventoryTransaction

class AnalyticsService:
    @staticmethod
    def get_dashboard_summary():
        now = timezone.now()
        today = now.date()
        seven_days_ago = today - timedelta(days=7)
        thirty_days_ago = today - timedelta(days=30)

        # Delivered and active orders
        all_orders = Order.objects.exclude(status=OrderStatus.CANCELLED)
        total_gmv = all_orders.aggregate(Sum('total_amount'))['total_amount__sum'] or 0.00
        total_orders_count = all_orders.count()
        aov = round(total_gmv / total_orders_count, 2) if total_orders_count > 0 else 0.00

        # Today's metrics
        today_orders = Order.objects.filter(created_at__date=today)
        today_sales = today_orders.exclude(status=OrderStatus.CANCELLED).aggregate(Sum('total_amount'))['total_amount__sum'] or 0.00
        today_count = today_orders.count()

        pending_orders = Order.objects.filter(status__in=[
            OrderStatus.PLACED, OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.PACKED, OrderStatus.READY_FOR_DELIVERY
        ]).count()
        delivered_orders = Order.objects.filter(status=OrderStatus.DELIVERED).count()
        cancelled_orders = Order.objects.filter(status=OrderStatus.CANCELLED).count()

        # Low stock & products
        low_stock_products = Product.objects.filter(is_active=True, stock_quantity__lte=F('min_stock_level')).count()
        total_products = Product.objects.filter(is_active=True).count()
        total_customers = CustomerProfile.objects.count()

        # 7-day revenue trend
        sales_trend = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            day_orders = Order.objects.filter(created_at__date=day).exclude(status=OrderStatus.CANCELLED)
            day_rev = day_orders.aggregate(Sum('total_amount'))['total_amount__sum'] or 0.00
            sales_trend.append({
                'date': day.strftime('%a, %d %b'),
                'revenue': float(day_rev),
                'orders': day_orders.count()
            })

        # Category sales distribution
        category_sales = OrderItem.objects.values(
            'product__category__name'
        ).annotate(
            total_sold=Sum('total_price'),
            item_count=Sum('quantity')
        ).order_by('-total_sold')[:6]

        cat_data = [
            {
                'category': item['product__category__name'] or 'General',
                'amount': float(item['total_sold'] or 0),
                'count': item['item_count']
            } for item in category_sales
        ]

        # Top products
        top_products = OrderItem.objects.values(
            'product__name'
        ).annotate(
            sold_qty=Sum('quantity'),
            sold_revenue=Sum('total_price')
        ).order_by('-sold_qty')[:5]

        top_prod_data = [
            {
                'name': item['product__name'],
                'quantity': item['sold_qty'],
                'revenue': float(item['sold_revenue'] or 0)
            } for item in top_products
        ]

        return {
            'overview': {
                'gmv': float(total_gmv),
                'total_orders': total_orders_count,
                'aov': float(aov),
                'today_sales': float(today_sales),
                'today_orders': today_count,
                'pending_orders': pending_orders,
                'delivered_orders': delivered_orders,
                'cancelled_orders': cancelled_orders,
                'low_stock_count': low_stock_products,
                'total_products': total_products,
                'total_customers': total_customers,
            },
            'sales_trend': sales_trend,
            'category_sales': cat_data,
            'top_products': top_prod_data,
        }
