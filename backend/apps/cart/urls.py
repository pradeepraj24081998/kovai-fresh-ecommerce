from django.urls import path
from .views import (
    CartDetailView,
    AddToCartView,
    UpdateCartItemView,
    ApplyCouponToCartView
)

urlpatterns = [
    path('', CartDetailView.as_view(), name='cart-detail'),
    path('add/', AddToCartView.as_view(), name='cart-add'),
    path('items/<uuid:item_id>/', UpdateCartItemView.as_view(), name='cart-item-update'),
    path('apply-coupon/', ApplyCouponToCartView.as_view(), name='cart-apply-coupon'),
]
