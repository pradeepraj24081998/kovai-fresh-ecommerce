from rest_framework import serializers
from .models import SupportTicket, TicketMessage, ReturnRefundRequest

class TicketMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)

    class Meta:
        model = TicketMessage
        fields = ['id', 'ticket', 'sender', 'sender_name', 'message', 'is_staff_reply', 'created_at']
        read_only_fields = ['id', 'sender', 'is_staff_reply', 'created_at']

class SupportTicketSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True, default='')
    messages = TicketMessageSerializer(many=True, read_only=True)

    class Meta:
        model = SupportTicket
        fields = ['id', 'ticket_number', 'user', 'user_name', 'order', 'order_number', 'category', 'subject', 'status', 'messages', 'created_at']
        read_only_fields = ['id', 'ticket_number', 'user', 'created_at']

class ReturnRefundRequestSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = ReturnRefundRequest
        fields = ['id', 'order', 'order_number', 'reason', 'status', 'refund_amount', 'created_at']
