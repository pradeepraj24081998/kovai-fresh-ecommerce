from django.urls import path
from .views import (
    CreatePaymentOrderView,
    VerifyPaymentView,
    RazorpayWebhookView,
    PaymentTransactionListView
)

urlpatterns = [
    path('create-order/', CreatePaymentOrderView.as_view(), name='payment-create-order'),
    path('verify/', VerifyPaymentView.as_view(), name='payment-verify'),
    path('webhook/', RazorpayWebhookView.as_view(), name='payment-webhook'),
    path('transactions/', PaymentTransactionListView.as_view(), name='payment-transactions'),
]
