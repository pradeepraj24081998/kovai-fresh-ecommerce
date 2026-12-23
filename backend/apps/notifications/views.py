from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.http import HttpResponse
from django.db.models import Count, Sum, Max
import csv

from .models import Notification
from .serializers import NotificationSerializer
from apps.accounts.permissions import IsAdminOrStaff
from apps.customers.models import CustomerProfile
from apps.accounts.models import User

class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'status': 'marked_read'})

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'all_marked_read'})


class WhatsAppMarketingViewSet(viewsets.ViewSet):
    """
    Administrative endpoints for WhatsApp Marketing, Customer Contact Retrieval,
    and 1-Click Broadcast List Export.
    """
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]

    @action(detail=False, methods=['get'], url_path='contacts')
    def get_contacts(self, request):
        """
        Returns all registered customer contacts with order velocity,
        phone numbers, and last active details for seasonal campaign dispatch.
        """
        profiles = CustomerProfile.objects.select_related('user').prefetch_related('addresses', 'orders').annotate(
            order_count=Count('orders'),
            total_spent=Sum('orders__total_amount'),
            last_order_date=Max('orders__created_at')
        ).order_by('-order_count', '-total_spent')

        contacts = []
        for p in profiles:
            user = p.user
            # Get phone from User or primary shipping Address
            phone = user.phone or ''
            address = p.addresses.first()
            if not phone and address:
                phone = address.phone or ''

            # Clean raw digits
            cleaned_phone = ''.join(ch for ch in phone if ch.isdigit())
            if len(cleaned_phone) == 10:
                intl_phone = f"91{cleaned_phone}"
            elif len(cleaned_phone) == 12 and cleaned_phone.startswith('91'):
                intl_phone = cleaned_phone
            else:
                intl_phone = cleaned_phone

            addr = p.addresses.filter(is_default=True).first() or p.addresses.first()
            formatted_address = ''
            if addr:
                parts = [
                    addr.house_flat_no,
                    addr.apartment_road,
                    addr.landmark if addr.landmark and addr.landmark.lower().startswith('near ') else (f"Near {addr.landmark}" if addr.landmark else None),
                    addr.city,
                    f"{addr.state} - {addr.pincode}" if addr.pincode else addr.state
                ]
                formatted_address = ", ".join(part for part in parts if part)

            city = addr.city if addr else 'Coimbatore'

            contacts.append({
                'id': str(p.id),
                'user_id': str(user.id),
                'name': user.full_name or 'Valued Customer',
                'first_name': user.first_name or user.full_name.split()[0] if user.full_name else 'Customer',
                'email': user.email,
                'phone': phone,
                'intl_phone': intl_phone,
                'city': city,
                'primary_address': formatted_address or 'No address saved yet',
                'address_type': addr.type if addr else 'N/A',
                'pincode': addr.pincode if addr else '',
                'order_count': p.order_count or 0,
                'total_spent': float(p.total_spent or 0),
                'last_order_date': p.last_order_date.strftime('%Y-%m-%d') if p.last_order_date else None,
                'role': user.role,
            })

        return Response({
            'total': len(contacts),
            'contacts': contacts
        })

    @action(detail=False, methods=['get'], url_path='export-csv')
    def export_csv(self, request):
        """
        Exports customer contacts into a CSV file formatted for WhatsApp Business
        Broadcast Lists and Google Contacts import.
        """
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="kovaifresh_whatsapp_customers.csv"'

        writer = csv.writer(response)
        writer.writerow(['Full Name', 'Phone Number', 'WhatsApp International Phone', 'Email', 'City', 'Total Orders', 'Total Spent (INR)'])

        profiles = CustomerProfile.objects.select_related('user').prefetch_related('addresses', 'orders').annotate(
            order_count=Count('orders'),
            total_spent=Sum('orders__total_amount')
        ).order_by('-order_count')

        for p in profiles:
            user = p.user
            phone = user.phone or ''
            address = p.addresses.first()
            if not phone and address:
                phone = address.phone or ''

            cleaned_phone = ''.join(ch for ch in phone if ch.isdigit())
            intl_phone = f"+91{cleaned_phone[-10:]}" if len(cleaned_phone) >= 10 else phone
            city = address.city if address else 'Coimbatore'

            writer.writerow([
                user.full_name or 'Customer',
                phone,
                intl_phone,
                user.email,
                city,
                p.order_count or 0,
                f"{float(p.total_spent or 0):.2f}"
            ])

        return response
