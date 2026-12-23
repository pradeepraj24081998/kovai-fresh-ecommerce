import os
import sys
import django
from decimal import Decimal
import datetime
from django.utils import timezone

# Setup django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
django.setup()

from apps.accounts.models import User, RoleChoices
from apps.customers.models import CustomerProfile, Address, AddressType
from apps.settings_app.models import StoreSettings, DeliveryZone
from apps.delivery.models import DeliverySlot, DeliveryExecutive
from apps.catalog.models import Category, Brand, Product, ProductVariant, UnitChoices
from apps.inventory.models import Supplier, StockBatch, InventoryTransaction, TransactionType
from apps.promotions.models import Coupon, DiscountType
from apps.orders.models import Order, OrderItem, OrderStatus, PaymentStatus, PaymentMethod

def seed():
    print("[*] Seeding Supermarket Database with Commercial Production Data...")

    # 1. Store Settings
    store = StoreSettings.get_settings()
    store.store_name = 'Kovai Fresh Supermarket'
    store.tagline = 'Farm Fresh Groceries & Daily Essentials Delivered in 30 Mins'
    store.support_phone = '+91 94432 10987'
    store.support_email = 'care@kovaifresh.in'
    store.address = '148, Cross Cut Road, Gandhipuram'
    store.city = 'Coimbatore'
    store.state = 'Tamil Nadu'
    store.pincode = '641012'
    store.gstin = '33AABCF4891M1Z8'
    store.fssai_license = '12422002000891'
    store.delivery_charge = Decimal('35.00')
    store.free_delivery_threshold = Decimal('499.00')
    store.min_order_amount = Decimal('99.00')
    store.save()
    print("✓ Store settings configured.")

    # 2. Delivery Zones
    DeliveryZone.objects.get_or_create(
        name='Gandhipuram / RS Puram (0-5 km)',
        defaults={'min_distance_km': 0.0, 'max_distance_km': 5.0, 'delivery_fee': Decimal('30.00'), 'min_order_amount': Decimal('99.00')}
    )
    DeliveryZone.objects.get_or_create(
        name='Peelamedu / Saravanampatti (5-10 km)',
        defaults={'min_distance_km': 5.0, 'max_distance_km': 10.0, 'delivery_fee': Decimal('50.00'), 'min_order_amount': Decimal('149.00')}
    )

    # 3. Delivery Slots
    slots_data = [
        ('Early Morning Express', datetime.time(7, 0), datetime.time(9, 0), 20, 1),
        ('Morning Slot', datetime.time(9, 0), datetime.time(11, 0), 30, 2),
        ('Midday Slot', datetime.time(11, 0), datetime.time(13, 0), 30, 3),
        ('Afternoon Slot', datetime.time(14, 0), datetime.time(16, 0), 25, 4),
        ('Evening Express', datetime.time(16, 0), datetime.time(18, 0), 35, 5),
        ('Night Rush', datetime.time(18, 0), datetime.time(20, 0), 40, 6),
        ('Late Night Delivery', datetime.time(20, 0), datetime.time(22, 0), 25, 7),
    ]
    for name, start, end, cap, order in slots_data:
        DeliverySlot.objects.get_or_create(
            name=name,
            defaults={'start_time': start, 'end_time': end, 'max_orders_per_day': cap, 'display_order': order}
        )
    print("✓ Delivery slots created.")

    # 4. Users & Roles
    # Super Admin
    admin_user, _ = User.objects.get_or_create(
        email='admin@freshsupermarket.in',
        defaults={
            'first_name': 'Karthik',
            'last_name': 'Raja',
            'phone': '9876543210',
            'role': RoleChoices.SUPER_ADMIN,
            'is_staff': True,
            'is_superuser': True,
            'is_verified': True
        }
    )
    admin_user.set_password('Admin@12345')
    admin_user.save()

    # Store Manager
    manager_user, _ = User.objects.get_or_create(
        email='manager@freshsupermarket.in',
        defaults={
            'first_name': 'Senthil',
            'last_name': 'Kumar',
            'phone': '9876543211',
            'role': RoleChoices.STORE_MANAGER,
            'is_staff': True,
            'is_verified': True
        }
    )
    manager_user.set_password('Manager@12345')
    manager_user.save()

    # Delivery Executive
    driver_user, _ = User.objects.get_or_create(
        email='driver@freshsupermarket.in',
        defaults={
            'first_name': 'Muthu',
            'last_name': 'Vel',
            'phone': '9876543212',
            'role': RoleChoices.DELIVERY_EXECUTIVE,
            'is_staff': True,
            'is_verified': True
        }
    )
    driver_user.set_password('Driver@12345')
    driver_user.save()
    driver_profile, _ = DeliveryExecutive.objects.get_or_create(
        user=driver_user,
        defaults={'vehicle_type': 'Ather 450X EV', 'vehicle_number': 'TN 38 BX 8841', 'rating': Decimal('4.9')}
    )

    # Customer
    customer_user, _ = User.objects.get_or_create(
        email='customer@gmail.com',
        defaults={
            'first_name': 'Priya',
            'last_name': 'Dharshini',
            'phone': '9876543213',
            'role': RoleChoices.CUSTOMER,
            'is_verified': True
        }
    )
    customer_user.set_password('Customer@12345')
    customer_user.save()
    cust_profile, _ = CustomerProfile.objects.get_or_create(user=customer_user, defaults={'wallet_balance': Decimal('250.00'), 'loyalty_points': 120})

    # Customer Address
    Address.objects.get_or_create(
        customer=cust_profile,
        recipient_name='Priya Dharshini',
        defaults={
            'phone': '9876543213',
            'type': AddressType.HOME,
            'is_default': True,
            'house_flat_no': 'Flat 3B, Green Meadows',
            'apartment_road': 'Trichy Road, Ramanathapuram',
            'landmark': 'Near Sungam Circle',
            'city': 'Coimbatore',
            'state': 'Tamil Nadu',
            'pincode': '641045',
            'latitude': Decimal('11.001200'),
            'longitude': Decimal('76.974500')
        }
    )
    print("✓ Demo accounts & addresses created.")

    # 5. Suppliers
    supplier_groceries, _ = Supplier.objects.get_or_create(
        name='Tamil Nadu Agro Commodities Ltd',
        defaults={'contact_person': 'Ranganathan', 'phone': '9442109876', 'email': 'ranga@tnagro.in', 'gstin': '33AABCT9981Q1Z1'}
    )
    supplier_dairy, _ = Supplier.objects.get_or_create(
        name='Kongu Dairy Farmers Syndicate',
        defaults={'contact_person': 'Murugesan', 'phone': '9442109877', 'email': 'sales@kongudairy.in', 'gstin': '33AABCK2291F1Z4'}
    )

    # 6. Categories (with Tamil names & icons)
    categories_info = [
        ('Groceries & Staples', 'மளிகை & தானியங்கள்', 'groceries-staples', 'ShoppingBag', True),
        ('Dairy, Bread & Eggs', 'பால் & முட்டை', 'dairy-bread-eggs', 'Milk', True),
        ('Farm Fresh Produce', 'காய்கறிகள் & பழங்கள்', 'farm-fresh-produce', 'Carrot', True),
        ('Beverages & Tea/Coffee', 'குளிர்பானங்கள் & தேநீர்', 'beverages', 'Coffee', True),
        ('Snacks & Biscuits', 'தின்பண்டங்கள்', 'snacks-biscuits', 'Cookie', True),
        ('Personal & Baby Care', 'தனிநபர் பராமரிப்பு', 'personal-baby-care', 'Heart', True),
        ('Cleaning & Household', 'வீட்டுப் பொருட்கள்', 'cleaning-household', 'Sparkles', True),
    ]
    cats = {}
    for name, tamil, slug, icon, feat in categories_info:
        cat, _ = Category.objects.get_or_create(
            slug=slug,
            defaults={'name': name, 'tamil_name': tamil, 'icon_name': icon, 'is_featured': feat}
        )
        cats[slug] = cat
    print("✓ Categories created.")

    # 7. Brands
    brands_info = [
        ('Aashirvaad', 'aashirvaad', True),
        ('Amul', 'amul', True),
        ('Heritage', 'heritage', True),
        ('Tata Sampann', 'tata-sampann', True),
        ('Fortune', 'fortune', True),
        ('Britannia', 'britannia', True),
        ('Parle', 'parle', False),
        ('Surf Excel', 'surf-excel', True),
        ('Vim', 'vim', False),
        ('Nescafe', 'nescafe', True),
        ('Idhayam', 'idhayam', True),
    ]
    brands = {}
    for name, slug, feat in brands_info:
        brand, _ = Brand.objects.get_or_create(slug=slug, defaults={'name': name, 'is_featured': feat})
        brands[slug] = brand
    print("✓ Brands created.")

    # 8. Products with variants and inventory ledger
    products_data = [
        # Groceries
        {
            'name': 'Aashirvaad Sharbati Select Whole Wheat Atta',
            'tamil_name': 'ஆசீர்வாத் சரபத்தி கோதுமை மாவு',
            'slug': 'aashirvaad-select-wheat-atta',
            'sku': 'GRO-ATT-001',
            'barcode': '8901030381012',
            'category': cats['groceries-staples'],
            'brand': brands['aashirvaad'],
            'unit': UnitChoices.KG,
            'weight_or_volume': '5 kg',
            'mrp': Decimal('350.00'),
            'selling_price': Decimal('315.00'),
            'stock': 120,
            'min_stock': 15,
            'thumbnail': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
            'is_featured': True,
            'is_today_deal': True,
            'variants': [
                ('1 kg', 'GRO-ATT-001-1KG', Decimal('75.00'), Decimal('68.00'), 50),
                ('5 kg', 'GRO-ATT-001-5KG', Decimal('350.00'), Decimal('315.00'), 45),
                ('10 kg', 'GRO-ATT-001-10KG', Decimal('680.00'), Decimal('610.00'), 25),
            ]
        },
        {
            'name': 'Royal Ponni Boiled Rice (Aged)',
            'tamil_name': 'முதல் தரம் பொன்னி புழுங்கல் அரிசி',
            'slug': 'royal-ponni-boiled-rice-aged',
            'sku': 'GRO-RIC-002',
            'barcode': '8901030381029',
            'category': cats['groceries-staples'],
            'brand': brands['tata-sampann'],
            'unit': UnitChoices.KG,
            'weight_or_volume': '5 kg',
            'mrp': Decimal('390.00'),
            'selling_price': Decimal('345.00'),
            'stock': 90,
            'min_stock': 20,
            'thumbnail': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
            'is_featured': True,
            'variants': [
                ('5 kg', 'GRO-RIC-002-5KG', Decimal('390.00'), Decimal('345.00'), 40),
                ('25 kg Bag', 'GRO-RIC-002-25KG', Decimal('1850.00'), Decimal('1650.00'), 50),
            ]
        },
        {
            'name': 'Tata Sampann Unpolished Toor Dal',
            'tamil_name': 'டாடா சம்பன் துவரம் பருப்பு',
            'slug': 'tata-sampann-unpolished-toor-dal',
            'sku': 'GRO-DAL-003',
            'barcode': '8901030381036',
            'category': cats['groceries-staples'],
            'brand': brands['tata-sampann'],
            'unit': UnitChoices.KG,
            'weight_or_volume': '1 kg',
            'mrp': Decimal('195.00'),
            'selling_price': Decimal('168.00'),
            'stock': 85,
            'min_stock': 10,
            'thumbnail': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
            'is_today_deal': True,
        },
        {
            'name': 'Idhayam Sesame Gingelly Oil (Cold Pressed)',
            'tamil_name': 'இதயம் நல்லெண்ணெய்',
            'slug': 'idhayam-sesame-gingelly-oil',
            'sku': 'GRO-OIL-004',
            'barcode': '8901030381043',
            'category': cats['groceries-staples'],
            'brand': brands['idhayam'],
            'unit': UnitChoices.L,
            'weight_or_volume': '1 L Pouch',
            'mrp': Decimal('320.00'),
            'selling_price': Decimal('289.00'),
            'stock': 110,
            'min_stock': 15,
            'thumbnail': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
            'is_featured': True,
        },
        {
            'name': 'Fortune Sunlite Refined Sunflower Oil',
            'tamil_name': 'பார்ச்சூன் சூரியகாந்தி எண்ணெய்',
            'slug': 'fortune-sunlite-sunflower-oil',
            'sku': 'GRO-OIL-005',
            'barcode': '8901030381050',
            'category': cats['groceries-staples'],
            'brand': brands['fortune'],
            'unit': UnitChoices.L,
            'weight_or_volume': '1 L Pouch',
            'mrp': Decimal('155.00'),
            'selling_price': Decimal('138.00'),
            'stock': 140,
            'min_stock': 20,
            'thumbnail': 'https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?w=600&auto=format&fit=crop&q=80',
            'is_today_deal': True,
        },
        # Dairy
        {
            'name': 'Amul Taaza Homogenised Toned Milk',
            'tamil_name': 'அமுல் டோன்டு பால்',
            'slug': 'amul-taaza-toned-milk',
            'sku': 'DAI-MLK-001',
            'barcode': '8901030382019',
            'category': cats['dairy-bread-eggs'],
            'brand': brands['amul'],
            'unit': UnitChoices.L,
            'weight_or_volume': '1 L Tetra',
            'mrp': Decimal('74.00'),
            'selling_price': Decimal('70.00'),
            'stock': 80,
            'min_stock': 10,
            'thumbnail': 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
        },
        {
            'name': 'Amul Pasteurised Salted Butter',
            'tamil_name': 'அமுல் வெண்ணெய்',
            'slug': 'amul-pasteurised-salted-butter',
            'sku': 'DAI-BUT-002',
            'barcode': '8901030382026',
            'category': cats['dairy-bread-eggs'],
            'brand': brands['amul'],
            'unit': UnitChoices.G,
            'weight_or_volume': '500 g',
            'mrp': Decimal('285.00'),
            'selling_price': Decimal('275.00'),
            'stock': 60,
            'min_stock': 10,
            'thumbnail': 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600&auto=format&fit=crop&q=80',
            'is_featured': True,
        },
        {
            'name': 'Fresh Farm Eggs (Table White, Pack of 12)',
            'tamil_name': 'பண்ணை முட்டை (12 எண்ணிக்கை)',
            'slug': 'fresh-farm-eggs-pack-12',
            'sku': 'DAI-EGG-003',
            'barcode': '8901030382033',
            'category': cats['dairy-bread-eggs'],
            'brand': None,
            'unit': UnitChoices.PACK,
            'weight_or_volume': 'Pack of 12',
            'mrp': Decimal('96.00'),
            'selling_price': Decimal('84.00'),
            'stock': 100,
            'min_stock': 15,
            'thumbnail': 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=600&auto=format&fit=crop&q=80',
            'is_today_deal': True,
        },
        # Produce
        {
            'name': 'Fresh Country Tomatoes (நாட்டு தக்காளி)',
            'tamil_name': 'நாட்டு தக்காளி',
            'slug': 'fresh-country-tomatoes',
            'sku': 'VEG-TOM-001',
            'barcode': '8901030383016',
            'category': cats['farm-fresh-produce'],
            'brand': None,
            'unit': UnitChoices.KG,
            'weight_or_volume': '1 kg',
            'mrp': Decimal('45.00'),
            'selling_price': Decimal('32.00'),
            'stock': 150,
            'min_stock': 20,
            'thumbnail': 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&auto=format&fit=crop&q=80',
            'is_flash_deal': True,
            'flash_deal_end': timezone.now() + datetime.timedelta(hours=18),
        },
        {
            'name': 'Fresh Red Small Onions (சின்ன வெங்காயம்)',
            'tamil_name': 'சாம்பார் சின்ன வெங்காயம்',
            'slug': 'fresh-red-shallots-small-onions',
            'sku': 'VEG-ONI-002',
            'barcode': '8901030383023',
            'category': cats['farm-fresh-produce'],
            'brand': None,
            'unit': UnitChoices.KG,
            'weight_or_volume': '1 kg',
            'mrp': Decimal('75.00'),
            'selling_price': Decimal('58.00'),
            'stock': 110,
            'min_stock': 15,
            'thumbnail': 'https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
            'is_today_deal': True,
        },
        {
            'name': 'Ooty Fresh Carrots (Crunchy Sweet)',
            'tamil_name': 'ஊட்டி கேரட்',
            'slug': 'ooty-fresh-carrots',
            'sku': 'VEG-CAR-003',
            'barcode': '8901030383030',
            'category': cats['farm-fresh-produce'],
            'brand': None,
            'unit': UnitChoices.KG,
            'weight_or_volume': '1 kg',
            'mrp': Decimal('65.00'),
            'selling_price': Decimal('48.00'),
            'stock': 75,
            'min_stock': 10,
            'thumbnail': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=600&auto=format&fit=crop&q=80',
            'is_featured': True,
        },
        {
            'name': 'Shimla Royal Delicious Red Apples',
            'tamil_name': 'சிம்லா ஆப்பிள்',
            'slug': 'shimla-royal-delicious-apples',
            'sku': 'FRU-APP-001',
            'barcode': '8901030384013',
            'category': cats['farm-fresh-produce'],
            'brand': None,
            'unit': UnitChoices.KG,
            'weight_or_volume': '1 kg (approx 4-5 pcs)',
            'mrp': Decimal('220.00'),
            'selling_price': Decimal('179.00'),
            'stock': 65,
            'min_stock': 10,
            'thumbnail': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
            'is_today_deal': True,
        },
        {
            'name': 'Robusta Fresh Bananas',
            'tamil_name': 'ரோபஸ்டா வாழைப்பழம்',
            'slug': 'robusta-fresh-bananas',
            'sku': 'FRU-BAN-002',
            'barcode': '8901030384020',
            'category': cats['farm-fresh-produce'],
            'brand': None,
            'unit': UnitChoices.KG,
            'weight_or_volume': '1 kg (approx 5-6 pcs)',
            'mrp': Decimal('55.00'),
            'selling_price': Decimal('42.00'),
            'stock': 120,
            'min_stock': 15,
            'thumbnail': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&auto=format&fit=crop&q=80',
            'is_today_deal': True,
        },
        # Beverages
        {
            'name': 'Nescafe Classic Instant Coffee Jar',
            'tamil_name': 'நெஸ்கஃபே காபி பவுடர்',
            'slug': 'nescafe-classic-instant-coffee-jar',
            'sku': 'BEV-COF-001',
            'barcode': '8901030385010',
            'category': cats['beverages'],
            'brand': brands['nescafe'],
            'unit': UnitChoices.G,
            'weight_or_volume': '100 g Jar',
            'mrp': Decimal('345.00'),
            'selling_price': Decimal('310.00'),
            'stock': 55,
            'min_stock': 8,
            'thumbnail': 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
            'is_featured': True,
        },
        # Snacks
        {
            'name': 'Britannia Good Day Cashew Cookies (Pack of 4)',
            'tamil_name': 'பிரிட்டானியா குட் டே பிஸ்கட்',
            'slug': 'britannia-good-day-cashew-pack',
            'sku': 'SNK-BIS-001',
            'barcode': '8901030386017',
            'category': cats['snacks-biscuits'],
            'brand': brands['britannia'],
            'unit': UnitChoices.PACK,
            'weight_or_volume': '600 g Super Saver',
            'mrp': Decimal('160.00'),
            'selling_price': Decimal('135.00'),
            'stock': 95,
            'min_stock': 15,
            'thumbnail': 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
        },
        # Cleaning & Household
        {
            'name': 'Surf Excel Quick Wash Detergent Powder',
            'tamil_name': 'சர்ப் எக்செல் துணி துவைக்கும் பவுடர்',
            'slug': 'surf-excel-quick-wash-powder',
            'sku': 'CLN-DET-001',
            'barcode': '8901030387014',
            'category': cats['cleaning-household'],
            'brand': brands['surf-excel'],
            'unit': UnitChoices.KG,
            'weight_or_volume': '2 kg + 1 kg Free',
            'mrp': Decimal('480.00'),
            'selling_price': Decimal('420.00'),
            'stock': 70,
            'min_stock': 10,
            'thumbnail': 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&auto=format&fit=crop&q=80',
            'is_best_seller': True,
        },
    ]

    for pdata in products_data:
        variants = pdata.pop('variants', [])
        p, created = Product.objects.get_or_create(
            slug=pdata['slug'],
            defaults={
                'name': pdata['name'],
                'tamil_name': pdata['tamil_name'],
                'sku': pdata['sku'],
                'barcode': pdata['barcode'],
                'category': pdata['category'],
                'brand': pdata['brand'],
                'unit': pdata['unit'],
                'weight_or_volume': pdata['weight_or_volume'],
                'mrp': pdata['mrp'],
                'selling_price': pdata['selling_price'],
                'stock_quantity': pdata['stock'],
                'min_stock_level': pdata['min_stock'],
                'thumbnail_url': pdata['thumbnail'],
                'short_description': f"Fresh superior quality {pdata['name']} packed under hygienic conditions.",
                'is_best_seller': pdata.get('is_best_seller', False),
                'is_featured': pdata.get('is_featured', False),
                'is_today_deal': pdata.get('is_today_deal', False),
                'is_flash_deal': pdata.get('is_flash_deal', False),
                'flash_deal_end': pdata.get('flash_deal_end'),
            }
        )
        if created:
            # Create Stock Batch
            batch = StockBatch.objects.create(
                product=p,
                batch_number=f"BAT-2026-{p.sku[-3:]}",
                supplier=supplier_groceries,
                cost_price=p.selling_price * Decimal('0.82'),
                quantity=p.stock_quantity,
                expiry_date=timezone.now().date() + datetime.timedelta(days=180)
            )

            # Record Opening Inventory Transaction in the Ledger
            InventoryTransaction.objects.create(
                product=p,
                batch=batch,
                transaction_type=TransactionType.OPENING,
                quantity_change=p.stock_quantity,
                stock_before=0,
                stock_after=p.stock_quantity,
                reference_id='INITIAL-SYSTEM-SETUP',
                performed_by=admin_user,
                notes='Initial opening stock setup during system deployment'
            )

            # Create variants if any
            for v_name, v_sku, v_mrp, v_sp, v_stock in variants:
                ProductVariant.objects.get_or_create(
                    sku=v_sku,
                    defaults={
                        'product': p,
                        'name': v_name,
                        'mrp': v_mrp,
                        'selling_price': v_sp,
                        'stock_quantity': v_stock,
                        'is_default': (v_name == p.weight_or_volume)
                    }
                )

    print("✓ Products, batches, variants, and stock ledger transactions created.")

    # 9. Coupons
    coupons_data = [
        ('FRESH100', 'Flat ₹100 OFF on orders above ₹499', DiscountType.FIXED, Decimal('100.00'), Decimal('499.00'), None),
        ('SUPER20', '20% OFF on your supermarket order (Max ₹150)', DiscountType.PERCENTAGE, Decimal('20.00'), Decimal('399.00'), Decimal('150.00')),
        ('FREEDEL', 'Free Express Home Delivery on all orders', DiscountType.FREE_DELIVERY, Decimal('0.00'), Decimal('199.00'), None),
    ]
    for code, desc, dtype, val, min_o, max_d in coupons_data:
        Coupon.objects.get_or_create(
            code=code,
            defaults={
                'description': desc,
                'discount_type': dtype,
                'discount_value': val,
                'min_order_value': min_o,
                'max_discount_amount': max_d,
                'start_date': timezone.now() - datetime.timedelta(days=1),
                'end_date': timezone.now() + datetime.timedelta(days=90),
                'total_usage_limit': 5000,
                'is_active': True
            }
        )
    print("✓ Promotional coupons created.")

    # 10. Sample Completed & In-Flight Orders with Delivery OTP and Assignments
    first_product = Product.objects.first()
    second_product = Product.objects.all()[1]
    first_slot = DeliverySlot.objects.first()
    first_addr = cust_profile.addresses.first()

    # Order 1: Delivered
    sample_order1, created1 = Order.objects.get_or_create(
        order_number='ORD-20260910-SAMPLE1',
        defaults={
            'customer': cust_profile,
            'status': OrderStatus.DELIVERED,
            'payment_status': PaymentStatus.PAID,
            'payment_method': PaymentMethod.RAZORPAY_UPI,
            'shipping_address': first_addr,
            'delivery_slot': first_slot,
            'delivery_date': timezone.now().date(),
            'delivery_otp': '4821',
            'subtotal': Decimal('660.00'),
            'delivery_fee': Decimal('0.00'),
            'tax_amount': Decimal('33.00'),
            'discount_amount': Decimal('100.00'),
            'total_amount': Decimal('560.00'),
            'coupon_code': 'FRESH100',
        }
    )
    if created1:
        OrderItem.objects.create(
            order=sample_order1,
            product=first_product,
            product_name=first_product.name,
            variant_name='5 kg',
            unit_price=first_product.selling_price,
            quantity=1,
            total_price=first_product.selling_price
        )
        sample_order1.add_timeline_entry(OrderStatus.PLACED, 'Order placed via UPI', customer_user)
        sample_order1.add_timeline_entry(OrderStatus.CONFIRMED, 'Payment confirmed', admin_user)
        sample_order1.add_timeline_entry(OrderStatus.PACKED, 'Items packed in store', manager_user)
        sample_order1.add_timeline_entry(OrderStatus.OUT_FOR_DELIVERY, 'Out for delivery with Muthu Vel', driver_user)
        sample_order1.add_timeline_entry(OrderStatus.DELIVERED, 'Customer verified OTP 4821. Delivered.', driver_user)

    # Order 2: Out for Delivery (Live demo order for driver portal and customer tracking)
    sample_order2, created2 = Order.objects.get_or_create(
        order_number='ORD-20260911-LIVE02',
        defaults={
            'customer': cust_profile,
            'status': OrderStatus.OUT_FOR_DELIVERY,
            'payment_status': PaymentStatus.PENDING,
            'payment_method': PaymentMethod.COD,
            'shipping_address': first_addr,
            'delivery_slot': first_slot,
            'delivery_date': timezone.now().date(),
            'delivery_otp': '7392',
            'subtotal': Decimal('345.00'),
            'delivery_fee': Decimal('35.00'),
            'tax_amount': Decimal('17.25'),
            'discount_amount': Decimal('0.00'),
            'total_amount': Decimal('380.00'),
        }
    )
    if created2:
        OrderItem.objects.create(
            order=sample_order2,
            product=second_product,
            product_name=second_product.name,
            variant_name='5 kg',
            unit_price=second_product.selling_price,
            quantity=1,
            total_price=second_product.selling_price
        )
        sample_order2.add_timeline_entry(OrderStatus.PLACED, 'Order placed with Cash on Delivery', customer_user)
        sample_order2.add_timeline_entry(OrderStatus.PACKED, 'Fresh items packed & sealed', manager_user)
        sample_order2.add_timeline_entry(OrderStatus.ASSIGNED, 'Assigned to driver Muthu Vel', admin_user)
        sample_order2.add_timeline_entry(OrderStatus.OUT_FOR_DELIVERY, 'Executive started delivery trip to Sungam Circle', driver_user)

        from apps.delivery.models import DeliveryAssignment, DeliveryAssignmentStatus
        DeliveryAssignment.objects.create(
            order=sample_order2,
            executive=driver_profile,
            status=DeliveryAssignmentStatus.OUT_FOR_DELIVERY
        )

    print("✓ Sample orders and timeline entries created.")
    print(">>> Seeding successfully completed!")
    print("--------------------------------------------------")
    print("Super Admin Login:       admin@freshsupermarket.in  / Admin@12345")
    print("Store Manager Login:     manager@freshsupermarket.in / Manager@12345")
    print("Delivery Driver Login:   driver@freshsupermarket.in  / Driver@12345")
    print("Customer Login:          customer@gmail.com          / Customer@12345")
    print("Live Tracking Demo OTP:  7392 (for Order ORD-20260911-LIVE02)")
    print("--------------------------------------------------")

if __name__ == '__main__':
    seed()
