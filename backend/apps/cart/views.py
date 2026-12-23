from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.core.exceptions import ValidationError
from .models import Cart, CartItem
from .serializers import CartSerializer, AddToCartSerializer, UpdateCartItemSerializer
from .services import CartService
from apps.promotions.models import Coupon

class CartDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        session_key = request.query_params.get('session_key') or request.session.session_key or 'guest'
        cart = CartService.get_or_create_cart(
            user=request.user if request.user.is_authenticated else None,
            session_key=session_key
        )
        serializer = CartSerializer(cart)
        return Response(serializer.data)

class AddToCartView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        session_key = data.get('session_key') or request.session.session_key or 'guest'
        cart = CartService.get_or_create_cart(
            user=request.user if request.user.is_authenticated else None,
            session_key=session_key
        )

        try:
            CartService.add_to_cart(
                cart=cart,
                product_id=data['product_id'],
                quantity=data.get('quantity', 1),
                variant_id=data.get('variant_id')
            )
            # Re-fetch cart
            cart.refresh_from_db()
            return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class UpdateCartItemView(APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request, item_id):
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quantity = serializer.validated_data['quantity']

        session_key = request.query_params.get('session_key') or 'guest'
        cart = CartService.get_or_create_cart(
            user=request.user if request.user.is_authenticated else None,
            session_key=session_key
        )

        try:
            CartService.update_quantity(cart, item_id, quantity)
            cart.refresh_from_db()
            return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, item_id):
        session_key = request.query_params.get('session_key') or 'guest'
        cart = CartService.get_or_create_cart(
            user=request.user if request.user.is_authenticated else None,
            session_key=session_key
        )
        cart.items.filter(id=item_id).delete()
        cart.refresh_from_db()
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)

class ApplyCouponToCartView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = request.data.get('code', '').strip().upper()
        session_key = request.data.get('session_key') or 'guest'
        cart = CartService.get_or_create_cart(
            user=request.user if request.user.is_authenticated else None,
            session_key=session_key
        )

        if not code:
            cart.coupon = None
            cart.save(update_fields=['coupon'])
            return Response(CartSerializer(cart).data)

        try:
            coupon = Coupon.objects.get(code=code, is_active=True)
            if not coupon.is_valid_now:
                return Response({'error': 'Coupon has expired.'}, status=status.HTTP_400_BAD_REQUEST)
            if cart.subtotal < coupon.min_order_value:
                return Response(
                    {'error': f"Coupon '{coupon.code}' requires a minimum cart subtotal of ₹{coupon.min_order_value}."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            cart.coupon = coupon
            cart.save(update_fields=['coupon'])
            return Response(CartSerializer(cart).data)
        except Coupon.DoesNotExist:
            return Response({'error': 'Invalid coupon code.'}, status=status.HTTP_400_BAD_REQUEST)
