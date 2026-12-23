from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import SupportTicket, TicketMessage, ReturnRefundRequest
from .serializers import SupportTicketSerializer, TicketMessageSerializer, ReturnRefundRequestSerializer
from apps.accounts.permissions import IsAdminOrStaff

class SupportTicketViewSet(viewsets.ModelViewSet):
    serializer_class = SupportTicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or user.role in ['SUPER_ADMIN', 'STORE_ADMIN', 'CUSTOMER_SUPPORT']:
            return SupportTicket.objects.select_related('user', 'order').prefetch_related('messages').all()
        return SupportTicket.objects.filter(user=user).select_related('user', 'order').prefetch_related('messages')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def reply(self, request, pk=None):
        ticket = self.get_object()
        msg_text = request.data.get('message', '').strip()
        if not msg_text:
            return Response({'error': 'Message cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)

        is_staff = request.user.is_staff or request.user.role != 'CUSTOMER'
        msg = TicketMessage.objects.create(
            ticket=ticket,
            sender=request.user,
            message=msg_text,
            is_staff_reply=is_staff
        )
        if is_staff:
            ticket.status = 'WAITING_CUSTOMER'
        else:
            ticket.status = 'IN_PROGRESS'
        ticket.save()

        return Response(TicketMessageSerializer(msg).data, status=status.HTTP_201_CREATED)

class ReturnRefundRequestViewSet(viewsets.ModelViewSet):
    serializer_class = ReturnRefundRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return ReturnRefundRequest.objects.select_related('order').all()
        return ReturnRefundRequest.objects.filter(order__customer__user=user).select_related('order')
