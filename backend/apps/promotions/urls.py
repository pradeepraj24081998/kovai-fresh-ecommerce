from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CouponViewSet,
    ApplyCouponView,
    LoyaltyHistoryView,
    SeasonMasterViewSet,
    OfferingMasterViewSet
)

router = DefaultRouter()
router.register(r'coupons', CouponViewSet, basename='coupon')
router.register(r'seasons', SeasonMasterViewSet, basename='season-master')
router.register(r'offerings', OfferingMasterViewSet, basename='offering-master')

urlpatterns = [
    path('apply-coupon/', ApplyCouponView.as_view(), name='apply-coupon'),
    path('loyalty/history/', LoyaltyHistoryView.as_view(), name='loyalty-history'),
    path('', include(router.urls)),
]
