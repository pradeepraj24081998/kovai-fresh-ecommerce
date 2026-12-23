from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.http import HttpResponse
from .models import CustomerProfile, Address
from .serializers import CustomerProfileSerializer, AddressSerializer
import csv

class CustomerProfileViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role in ['SUPER_ADMIN', 'STORE_ADMIN', 'STORE_MANAGER']:
            # Return customer accounts (excluding pure staff/driver accounts unless they are customers)
            return CustomerProfile.objects.filter(user__role='CUSTOMER').select_related('user').prefetch_related('addresses', 'orders').order_by('-created_at')
        return CustomerProfile.objects.filter(user=self.request.user).select_related('user').prefetch_related('addresses', 'orders')

    @action(detail=False, methods=['get', 'put', 'patch'])
    def me(self, request):
        profile, _ = CustomerProfile.objects.get_or_create(user=request.user)
        if request.method in ['PUT', 'PATCH']:
            serializer = self.get_serializer(profile, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='export-csv')
    def export_csv(self, request):
        """
        Exports customer directory with full primary address fields to CSV.
        """
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="kovaifresh_customers_with_addresses.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'Customer Name', 'Phone', 'Email', 'Wallet Balance', 'Loyalty Points',
            'Address Type', 'Recipient Name', 'House/Flat No', 'Apartment/Road',
            'Landmark', 'City', 'State', 'Pincode', 'Total Orders', 'Total Spent (INR)',
            'Last Order Date'
        ])

        profiles = CustomerProfile.objects.filter(user__role='CUSTOMER').select_related('user').prefetch_related('addresses', 'orders').order_by('-created_at')

        for p in profiles:
            user = p.user
            addr = p.addresses.filter(is_default=True).first() or p.addresses.first()
            phone = user.phone or (addr.phone if addr else '')
            total_orders = p.orders.count()
            total_spent = sum(o.total_amount for o in p.orders.all())
            last_order = p.orders.order_by('-created_at').first()
            last_order_str = last_order.created_at.strftime('%Y-%m-%d') if last_order else 'None'

            writer.writerow([
                user.full_name,
                phone,
                user.email,
                float(p.wallet_balance),
                p.loyalty_points,
                addr.type if addr else 'N/A',
                addr.recipient_name if addr else user.full_name,
                addr.house_flat_no if addr else '',
                addr.apartment_road if addr else '',
                addr.landmark if addr else '',
                addr.city if addr else '',
                addr.state if addr else '',
                addr.pincode if addr else '',
                total_orders,
                f"{float(total_spent):.2f}",
                last_order_str
            ])

        return response


class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(customer__user=self.request.user)

    def perform_create(self, serializer):
        profile, _ = CustomerProfile.objects.get_or_create(user=self.request.user)
        serializer.save(customer=profile)
