from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DeliverySlotViewSet, DeliveryExecutiveViewSet, DeliveryAssignmentViewSet

router = DefaultRouter()
router.register(r'slots', DeliverySlotViewSet, basename='delivery-slot')
router.register(r'executives', DeliveryExecutiveViewSet, basename='delivery-executive')
router.register(r'assignments', DeliveryAssignmentViewSet, basename='delivery-assignment')

urlpatterns = [
    path('', include(router.urls)),
]
