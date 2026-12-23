from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.core.exceptions import ValidationError
from .models import Coupon, LoyaltyTransaction, SeasonMaster, OfferingMaster
from .serializers import (
    CouponSerializer,
    ApplyCouponSerializer,
    LoyaltyTransactionSerializer,
    SeasonMasterSerializer,
    OfferingMasterSerializer
)
from .services import PromotionService
from apps.accounts.permissions import IsAdminOrStaff

class CouponViewSet(viewsets.ModelViewSet):
    lookup_field = 'code'
    serializer_class = CouponSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'active']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated and self.request.user.is_staff:
            return Coupon.objects.all()
        return Coupon.objects.filter(is_active=True)

class SeasonMasterViewSet(viewsets.ModelViewSet):
    queryset = SeasonMaster.objects.all().prefetch_related('offerings')
    serializer_class = SeasonMasterSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

class OfferingMasterViewSet(viewsets.ModelViewSet):
    queryset = OfferingMaster.objects.all().select_related('season')
    serializer_class = OfferingMasterSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

class ApplyCouponView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ApplyCouponSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            result = PromotionService.validate_and_apply_coupon(
                code=data['code'],
                subtotal=data['subtotal'],
                user=request.user if request.user.is_authenticated else None,
                delivery_fee=data.get('delivery_fee', 0)
            )
            return Response(result, status=status.HTTP_200_OK)
        except ValidationError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class LoyaltyHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        txs = LoyaltyTransaction.objects.filter(user=request.user)[:50]
        serializer = LoyaltyTransactionSerializer(txs, many=True)
        return Response(serializer.data)
