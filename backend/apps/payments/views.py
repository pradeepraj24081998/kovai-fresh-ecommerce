from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.core.exceptions import ValidationError
from django.shortcuts import get_object_or_404
from .models import PaymentTransaction
from .serializers import (
    PaymentTransactionSerializer,
    CreateRazorpayOrderSerializer,
    VerifyPaymentSerializer
)
from .services import PaymentService
from apps.orders.models import Order
from apps.accounts.permissions import IsAdminOrStaff

class CreatePaymentOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CreateRazorpayOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        order = get_object_or_404(Order, id=data['order_id'], customer__user=request.user)

        try:
            payment_info = PaymentService.create_razorpay_order(
                order=order,
                idempotency_key=data.get('idempotency_key')
            )
            return Response(payment_info, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class VerifyPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = VerifyPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            tx = PaymentService.verify_payment(
                order_id=data['order_id'],
                gateway_order_id=data['gateway_order_id'],
                gateway_payment_id=data['gateway_payment_id'],
                gateway_signature=data['gateway_signature']
            )
            return Response(PaymentTransactionSerializer(tx).data, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class RazorpayWebhookView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        signature = request.headers.get('X-Razorpay-Signature', '')
        payload = request.body.decode('utf-8')

        try:
            result = PaymentService.process_webhook(payload, signature)
            return Response(result, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class PaymentTransactionListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]

    def get(self, request):
        txs = PaymentTransaction.objects.select_related('order').all()[:100]
        return Response(PaymentTransactionSerializer(txs, many=True).data)
