from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SupportTicketViewSet, ReturnRefundRequestViewSet

router = DefaultRouter()
router.register(r'tickets', SupportTicketViewSet, basename='support-ticket')
router.register(r'refunds', ReturnRefundRequestViewSet, basename='return-refund')

urlpatterns = [
    path('', include(router.urls)),
]
