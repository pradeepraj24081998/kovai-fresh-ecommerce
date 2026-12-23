from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters
from django.core.exceptions import ValidationError
from django.shortcuts import get_object_or_404
from .models import Order, OrderStatus, OrderItem
from .serializers import (
    OrderListSerializer,
    OrderDetailSerializer,
    CreateOrderSerializer,
    OrderStatusUpdateSerializer
)
from .services import OrderService
from apps.delivery.models import DeliveryExecutive, DeliveryAssignment, DeliveryAssignmentStatus
from apps.cart.services import CartService
from apps.settings_app.models import StoreSettings
from apps.accounts.permissions import IsAdminOrStaff

class OrderViewSet(viewsets.ModelViewSet):
    lookup_field = 'order_number'
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'payment_status', 'payment_method', 'delivery_date']
    search_fields = ['order_number', 'customer__user__email', 'customer__user__first_name', 'customer__user__phone']
    ordering_fields = ['created_at', 'total_amount']
    ordering = ['-created_at']

    def get_permissions(self):
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or user.role in ['SUPER_ADMIN', 'STORE_ADMIN', 'STORE_MANAGER', 'ORDER_MANAGER']:
            return Order.objects.select_related('customer__user', 'shipping_address', 'delivery_slot').prefetch_related('items', 'timeline').all()
        return Order.objects.filter(customer__user=user).select_related('customer__user', 'shipping_address', 'delivery_slot').prefetch_related('items', 'timeline')

    def get_serializer_class(self):
        if self.action in ['retrieve', 'track']:
            return OrderDetailSerializer
        return OrderListSerializer

    def create(self, request):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            order = OrderService.create_order_from_cart(
                user=request.user,
                cart_id=data['cart_id'],
                address_id=data['address_id'],
                slot_id=data['slot_id'],
                delivery_date=data['delivery_date'],
                payment_method=data['payment_method'],
                special_instructions=data.get('special_instructions', '')
            )
            return Response(OrderDetailSerializer(order).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminOrStaff])
    def update_status(self, request, order_number=None):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        new_status = serializer.validated_data['status']
        notes = serializer.validated_data.get('notes', '')

        order.status = new_status
        order.save(update_fields=['status', 'updated_at'])
        order.add_timeline_entry(new_status, notes=notes, user=request.user)

        return Response(OrderDetailSerializer(order).data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated, IsAdminOrStaff])
    def assign_driver(self, request, order_number=None):
        order = self.get_object()
        driver_id = request.data.get('driver_id')
        if not driver_id:
            return Response({'error': 'driver_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        driver = get_object_or_404(DeliveryExecutive, id=driver_id)
        
        # Create or update assignment
        assignment, created = DeliveryAssignment.objects.update_or_create(
            order=order,
            defaults={
                'executive': driver,
                'status': DeliveryAssignmentStatus.ASSIGNED
            }
        )

        order.status = OrderStatus.ASSIGNED
        order.save(update_fields=['status'])
        order.add_timeline_entry(
            OrderStatus.ASSIGNED,
            notes=f"Assigned to delivery executive {driver.user.full_name} ({driver.user.phone})",
            user=request.user
        )

        return Response(OrderDetailSerializer(order).data)

    @action(detail=True, methods=['post'])
    def cancel(self, request, order_number=None):
        order = self.get_object()
        reason = request.data.get('reason', 'Cancelled by customer')
        try:
            order.cancel_order(reason=reason, user=request.user)
            return Response(OrderDetailSerializer(order).data)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def reorder(self, request, order_number=None):
        order = self.get_object()
        cart = CartService.get_or_create_cart(user=request.user)
        added_count = 0
        for item in order.items.all():
            try:
                CartService.add_to_cart(cart, item.product.id, quantity=item.quantity)
                added_count += 1
            except Exception:
                pass
        return Response({'message': f'Reordered {added_count} items to your cart.', 'cart_id': str(cart.id)})

    @action(detail=True, methods=['get'])
    def invoice(self, request, order_number=None):
        order = self.get_object()
        store = StoreSettings.get_settings()
        
        invoice_data = {
            'store': {
                'name': store.store_name,
                'address': store.address,
                'city': f"{store.city}, {store.state} - {store.pincode}",
                'phone': store.support_phone,
                'email': store.support_email,
                'gstin': store.gstin,
                'fssai': store.fssai_license,
            },
            'invoice_number': order.invoice_number,
            'order_number': order.order_number,
            'date': order.created_at.strftime('%d-%m-%Y %I:%M %p'),
            'customer': {
                'name': order.customer.user.full_name,
                'phone': order.customer.user.phone,
                'email': order.customer.user.email,
                'address': f"{order.shipping_address.house_flat_no}, {order.shipping_address.apartment_road}, {order.shipping_address.city} - {order.shipping_address.pincode}"
            },
            'items': [
                {
                    'name': f"{item.product_name} {item.variant_name}".strip(),
                    'hsn': item.hsn_code,
                    'qty': item.quantity,
                    'price': float(item.unit_price),
                    'tax_rate': float(item.tax_rate),
                    'tax_amount': float(item.tax_amount),
                    'total': float(item.total_price)
                } for item in order.items.all()
            ],
            'subtotal': float(order.subtotal),
            'delivery_fee': float(order.delivery_fee),
            'tax_amount': float(order.tax_amount),
            'discount_amount': float(order.discount_amount),
            'total_amount': float(order.total_amount),
            'payment_method': order.payment_method,
            'payment_status': order.payment_status,
        }
        return Response(invoice_data)
