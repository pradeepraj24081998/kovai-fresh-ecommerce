from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.core.exceptions import ValidationError
from .models import DeliverySlot, DeliveryExecutive, DeliveryAssignment, DeliveryAssignmentStatus
from .serializers import (
    DeliverySlotSerializer,
    DeliveryExecutiveSerializer,
    DeliveryAssignmentSerializer,
    CompleteDeliveryWithOTPSerializer
)
from .services import DeliveryService
from apps.accounts.permissions import IsAdminOrStaff, IsDeliveryStaff

class DeliverySlotViewSet(viewsets.ModelViewSet):
    serializer_class = DeliverySlotSerializer

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated and self.request.user.is_staff:
            return DeliverySlot.objects.all()
        return DeliverySlot.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'available_for_date']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrStaff()]

    @action(detail=False, methods=['get'])
    def available_for_date(self, request):
        date_str = request.query_params.get('date', timezone.now().date().isoformat())
        slots = DeliveryService.get_available_slots_for_date(date_str)
        return Response(slots)

class DeliveryExecutiveViewSet(viewsets.ModelViewSet):
    queryset = DeliveryExecutive.objects.select_related('user').all().order_by('-created_at')
    serializer_class = DeliveryExecutiveSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrStaff]
    filterset_fields = ['is_available', 'vehicle_type', 'user__is_active']
    search_fields = ['user__first_name', 'user__last_name', 'user__email', 'user__phone', 'vehicle_number']

    @action(detail=True, methods=['post', 'patch'], url_path='toggle-availability')
    def toggle_availability(self, request, pk=None):
        executive = self.get_object()
        if 'is_available' in request.data:
            executive.is_available = bool(request.data.get('is_available'))
        else:
            executive.is_available = not executive.is_available
        executive.save(update_fields=['is_available'])
        return Response(self.get_serializer(executive).data)

class DeliveryAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = DeliveryAssignmentSerializer

    def get_permissions(self):
        return [permissions.IsAuthenticated(), IsDeliveryStaff()]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['SUPER_ADMIN', 'STORE_ADMIN', 'DELIVERY_MANAGER']:
            return DeliveryAssignment.objects.select_related('order', 'executive__user').all()
        return DeliveryAssignment.objects.filter(executive__user=user).select_related('order', 'executive__user')

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        assignment = self.get_object()
        new_status = request.data.get('status')
        if new_status not in DeliveryAssignmentStatus.values:
            return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)
        
        assignment.status = new_status
        if new_status == DeliveryAssignmentStatus.ACCEPTED:
            assignment.accepted_at = timezone.now()
        elif new_status == DeliveryAssignmentStatus.PICKED_UP:
            assignment.picked_up_at = timezone.now()
        assignment.save()

        # Sync order status
        if new_status == DeliveryAssignmentStatus.OUT_FOR_DELIVERY:
            assignment.order.status = 'OUT_FOR_DELIVERY'
            assignment.order.save(update_fields=['status'])

        return Response(self.get_serializer(assignment).data)

    @action(detail=True, methods=['post'])
    def verify_otp(self, request, pk=None):
        serializer = CompleteDeliveryWithOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            assignment = DeliveryService.verify_and_complete_delivery(
                assignment_id=pk,
                entered_otp=data['otp'],
                executive_user=request.user,
                cod_amount=data.get('cod_collected', 0)
            )
            return Response(self.get_serializer(assignment).data, status=status.HTTP_200_OK)
        except ValidationError as e:
            msg = e.messages[0] if getattr(e, 'messages', None) else str(e)
            return Response({'error': msg}, status=status.HTTP_400_BAD_REQUEST)
