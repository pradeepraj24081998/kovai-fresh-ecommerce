import random
from django.utils import timezone
from django.core.exceptions import ValidationError
from django.db import transaction
from .models import DeliverySlot, DeliveryExecutive, DeliveryAssignment, DeliveryAssignmentStatus

class DeliveryService:
    @staticmethod
    def generate_delivery_otp():
        return f"{random.randint(1000, 9999)}"

    @staticmethod
    def get_available_slots_for_date(target_date):
        from apps.orders.models import Order
        slots = DeliverySlot.objects.filter(is_active=True)
        results = []
        for s in slots:
            booked_count = Order.objects.filter(
                delivery_date=target_date,
                delivery_slot=s
            ).exclude(status='CANCELLED').count()

            is_available = booked_count < s.max_orders_per_day
            results.append({
                'id': str(s.id),
                'name': s.name,
                'start_time': s.start_time.strftime('%H:%M'),
                'end_time': s.end_time.strftime('%H:%M'),
                'is_available': is_available,
                'booked_count': booked_count,
                'capacity': s.max_orders_per_day,
            })
        return results

    @staticmethod
    @transaction.atomic
    def verify_and_complete_delivery(assignment_id, entered_otp, executive_user, cod_amount=0):
        assignment = DeliveryAssignment.objects.select_for_update().select_related('order', 'executive__user').get(id=assignment_id)
        
        # Verify that executive is assigned
        if assignment.executive.user != executive_user and not executive_user.is_staff:
            raise ValidationError("You are not authorized to complete this delivery.")

        order = assignment.order
        if str(order.delivery_otp).strip() != str(entered_otp).strip():
            raise ValidationError("Invalid Delivery OTP. Please verify with the customer.")

        assignment.otp_verified = True
        assignment.status = DeliveryAssignmentStatus.DELIVERED
        assignment.delivered_at = timezone.now()
        if cod_amount > 0:
            assignment.cod_collected = cod_amount
        assignment.save()

        # Update order status
        order.mark_as_delivered()

        # Update driver stats
        assignment.executive.total_completed_orders += 1
        assignment.executive.save(update_fields=['total_completed_orders'])

        return assignment
