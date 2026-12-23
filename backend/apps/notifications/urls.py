from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import NotificationViewSet, WhatsAppMarketingViewSet

router = DefaultRouter()
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'whatsapp', WhatsAppMarketingViewSet, basename='whatsapp-marketing')

urlpatterns = [
    path('', include(router.urls)),
]
