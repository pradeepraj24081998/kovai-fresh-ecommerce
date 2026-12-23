from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StoreSettingsView, DeliveryZoneViewSet

router = DefaultRouter()
router.register(r'zones', DeliveryZoneViewSet, basename='delivery-zone')

urlpatterns = [
    path('store/', StoreSettingsView.as_view(), name='store-settings'),
    path('', include(router.urls)),
]
