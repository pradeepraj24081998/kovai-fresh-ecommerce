from django.test import TestCase
from decimal import Decimal
from django.utils import timezone
from apps.accounts.models import User, RoleChoices
from apps.customers.models import CustomerProfile, Address
from apps.catalog.models import Category, Product, UnitChoices
from apps.inventory.models import InventoryTransaction, TransactionType
from apps.inventory.services import InventoryService
from apps.promotions.models import Coupon, DiscountType
from apps.promotions.services import PromotionService
from apps.delivery.models import DeliverySlot, DeliveryExecutive, DeliveryAssignment
from apps.delivery.services import DeliveryService
from apps.orders.models import Order, OrderStatus
from apps.payments.services import PaymentService
from django.core.exceptions import ValidationError

class SupermarketCorePlatformTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='testcustomer@example.com',
            password='TestPassword123',
            role=RoleChoices.CUSTOMER
        )
        self.profile, _ = CustomerProfile.objects.get_or_create(user=self.user)
        self.category = Category.objects.create(name='Test Category', slug='test-category')
        self.product = Product.objects.create(
            name='Test Atta',
            slug='test-atta',
            sku='TEST-SKU-001',
            category=self.category,
            unit=UnitChoices.KG,
            weight_or_volume='1 kg',
            mrp=Decimal('100.00'),
            selling_price=Decimal('90.00'),
            stock_quantity=50,
            min_stock_level=5
        )
        self.slot = DeliverySlot.objects.create(
            name='Test Slot',
            start_time='09:00',
            end_time='11:00',
            max_orders_per_day=5
        )
        self.address = Address.objects.create(
            customer=self.profile,
            recipient_name='Test User',
            phone='9876543210',
            house_flat_no='12A',
            apartment_road='Main Road',
            city='Coimbatore',
            pincode='641001'
        )

    def test_inventory_ledger_double_entry(self):
        """Verify that adjusting stock creates an audit ledger entry and updates stock quantity"""
        entry = InventoryService.adjust_stock(
            product_id=self.product.id,
            quantity_change=10,
            transaction_type=TransactionType.PURCHASE,
            reference_id='PO-TEST-001',
            notes='Test Purchase Receipt'
        )
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 60)
        self.assertEqual(entry.stock_before, 50)
        self.assertEqual(entry.stock_after, 60)
        self.assertEqual(entry.transaction_type, TransactionType.PURCHASE)

    def test_inventory_prevents_overselling(self):
        """Verify that deducting more than available stock raises ValidationError"""
        with self.assertRaises(ValidationError):
            InventoryService.adjust_stock(
                product_id=self.product.id,
                quantity_change=-100,
                transaction_type=TransactionType.SALE
            )

    def test_coupon_validation_and_discount(self):
        """Verify coupon threshold and discount calculation"""
        coupon = Coupon.objects.create(
            code='SAVE50',
            description='Flat 50 off',
            discount_type=DiscountType.FIXED,
            discount_value=Decimal('50.00'),
            min_order_value=Decimal('300.00'),
            start_date=timezone.now() - timezone.timedelta(days=1),
            end_date=timezone.now() + timezone.timedelta(days=10),
            total_usage_limit=100
        )
        
        # Test order below minimum value
        with self.assertRaises(ValidationError):
            PromotionService.validate_and_apply_coupon('SAVE50', subtotal=Decimal('200.00'), user=self.user)

        # Test valid order
        result = PromotionService.validate_and_apply_coupon('SAVE50', subtotal=Decimal('400.00'), user=self.user)
        self.assertEqual(result['discount'], Decimal('50.00'))

    def test_delivery_otp_generation_and_completion(self):
        """Verify OTP required for delivery completion"""
        otp = DeliveryService.generate_delivery_otp()
        self.assertEqual(len(otp), 4)

        order = Order.objects.create(
            customer=self.profile,
            shipping_address=self.address,
            delivery_slot=self.slot,
            delivery_date=timezone.now().date(),
            delivery_otp='9431',
            subtotal=Decimal('90.00'),
            total_amount=Decimal('90.00')
        )

        driver_user = User.objects.create_user(
            email='testdriver@example.com',
            password='TestDriver123',
            role=RoleChoices.DELIVERY_EXECUTIVE
        )
        exec_profile = DeliveryExecutive.objects.create(user=driver_user)
        assignment = DeliveryAssignment.objects.create(order=order, executive=exec_profile)

        # Entering wrong OTP must fail
        with self.assertRaises(ValidationError):
            DeliveryService.verify_and_complete_delivery(assignment.id, entered_otp='0000', executive_user=driver_user)

        # Entering correct OTP succeeds
        completed = DeliveryService.verify_and_complete_delivery(assignment.id, entered_otp='9431', executive_user=driver_user)
        self.assertTrue(completed.otp_verified)
        order.refresh_from_db()
        self.assertEqual(order.status, OrderStatus.DELIVERED)
