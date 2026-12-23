r"""
Idempotent load-test product seeder for mobile (Flutter) & web (Next.js) testing.
Creates 320 supermarket products (SKUs: LOAD-001 .. LOAD-320) across all categories
with verified Unsplash image URLs and matching ProductImage rows.

Usage:
    .\venv\Scripts\python backend\seed_load_test_products.py
"""
import os
import sys
import random
from decimal import Decimal
from datetime import timedelta

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE_DIR)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")

import django
django.setup()

from django.utils import timezone
from django.utils.text import slugify
from apps.catalog.models import Category, Brand, Product, ProductImage, UnitChoices


CATEGORY_DATA = {
    "farm-fresh-produce": {
        "names": [
            ("Fresh Tomato", "தக்காளி"),
            ("Red Onion", "வெங்காயம்"),
            ("Country Potato", "உருளைக்கிழங்கு"),
            ("Ooty Carrot", "ஊட்டி கேரட்"),
            ("Green Beans", "பீன்ஸ்"),
            ("Fresh Spinach", "கீரை"),
            ("Robusta Banana", "வாழைப்பழம்"),
            ("Shimla Apple", "ஆப்பிள்"),
            ("Sweet Orange", "ஆரஞ்சு"),
            ("Pomegranate", "மாதுளை"),
            ("Coriander Bunch", "கொத்தமல்லி"),
            ("Green Chilli", "பச்சை மிளகாய்"),
        ],
        "unit": UnitChoices.KG,
        "pack_labels": ["500 g", "1 kg", "2 kg"],
        "images": [
            "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (25, 240),
        "gst": Decimal("0.00"),
    },
    "groceries-staples": {
        "names": [
            ("Ponni Boiled Rice", "பொன்னி அரிசி"),
            ("Basmati Rice", "பாஸ்மதி அரிசி"),
            ("Toor Dal", "துவரம் பருப்பு"),
            ("Moong Dal", "பாசிப்பருப்பு"),
            ("Chakki Fresh Atta", "கோதுமை மாவு"),
            ("Gingelly Oil", "நல்லெண்ணெய்"),
            ("Sunflower Oil", "சூரியகாந்தி எண்ணெய்"),
            ("Turmeric Powder", "மஞ்சள் தூள்"),
            ("Sambar Powder", "சாம்பார் பொடி"),
            ("Crystal Salt", "கல் உப்பு"),
        ],
        "unit": UnitChoices.PACK,
        "pack_labels": ["500 g", "1 kg", "5 kg", "1 L"],
        "images": [
            "https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (45, 790),
        "gst": Decimal("5.00"),
    },
    "dairy-bread-eggs": {
        "names": [
            ("Full Cream Milk", "பால்"),
            ("Farm Fresh Eggs", "முட்டை"),
            ("Salted Butter", "வெண்ணெய்"),
            ("Fresh Curd", "தயிர்"),
            ("Paneer Block", "பன்னீர்"),
            ("Whole Wheat Bread", "பிரட்"),
            ("Cow Ghee", "நெய்"),
            ("Cheese Slices", "சீஸ்"),
        ],
        "unit": UnitChoices.PACK,
        "pack_labels": ["200 g", "500 ml", "1 L", "6 pcs", "12 pcs"],
        "images": [
            "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (32, 420),
        "gst": Decimal("5.00"),
    },
    "beverages": {
        "names": [
            ("Filter Coffee Powder", "பில்டர் காபி"),
            ("Assam Leaf Tea", "தேயிலை"),
            ("Green Tea Bags", "கிரீன் டீ"),
            ("Mango Juice", "மாம்பழ சாறு"),
            ("Rose Milk Syrup", "ரோஸ் மில்க்"),
            ("Coconut Water", "இளநீர்"),
        ],
        "unit": UnitChoices.L,
        "pack_labels": ["200 g", "250 g", "500 ml", "1 L"],
        "images": [
            "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (40, 390),
        "gst": Decimal("12.00"),
    },
    "snacks-biscuits": {
        "names": [
            ("Butter Biscuits", "பிஸ்கட்"),
            ("Masala Mixture", "மிக்சர்"),
            ("Kai Murukku", "முறுக்கு"),
            ("Roasted Cashews", "முந்திரி"),
            ("Salted Peanuts", "நிலக்கடலை"),
            ("Dark Chocolate Bar", "சாக்லேட்"),
        ],
        "unit": UnitChoices.PACK,
        "pack_labels": ["100 g", "200 g", "400 g", "500 g"],
        "images": [
            "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (20, 350),
        "gst": Decimal("12.00"),
    },
    "cleaning-household": {
        "names": [
            ("Dishwash Liquid", "பாத்திரம் கழுவும் திரவம்"),
            ("Laundry Detergent", "சலவைத் தூள்"),
            ("Floor Cleaner", "தரை சுத்திகரிப்பான்"),
            ("Toilet Cleaner", "கழிப்பறை சுத்திகரிப்பான்"),
            ("Garbage Bags", "குப்பைப் பைகள்"),
        ],
        "unit": UnitChoices.PACK,
        "pack_labels": ["500 ml", "1 L", "2 kg", "30 pcs"],
        "images": [
            "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (55, 490),
        "gst": Decimal("18.00"),
    },
    "personal-baby-care": {
        "names": [
            ("Herbal Bath Soap", "குளியல் சோப்பு"),
            ("Coconut Hair Oil", "தேங்காய் எண்ணெய்"),
            ("Anti-Dandruff Shampoo", "ஷாம்பூ"),
            ("Mint Toothpaste", "பற்பசை"),
            ("Baby Wet Wipes", "குழந்தை வைப்ஸ்"),
        ],
        "unit": UnitChoices.PACK,
        "pack_labels": ["100 g", "200 ml", "400 ml", "72 pcs"],
        "images": [
            "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=80",
        ],
        "price_range": (45, 520),
        "gst": Decimal("18.00"),
    },
}

ADJECTIVES = ["Premium", "Organic", "Fresh", "Classic", "Value Pack", "Family", "Select", "Natural"]


def seed_products(count=320):
    rng = random.Random(2026)
    categories = {c.slug: c for c in Category.objects.all()}
    brands = list(Brand.objects.all())
    if not categories:
        raise RuntimeError("No categories found. Run backend/seed_data.py first.")

    cat_slugs = [slug for slug in CATEGORY_DATA if slug in categories]
    if not cat_slugs:
        cat_slugs = list(categories.keys())

    created_count = 0
    existing_count = 0
    now = timezone.now()

    for i in range(1, count + 1):
        sku = f"LOAD-{i:03d}"
        if Product.objects.filter(sku=sku).exists():
            existing_count += 1
            continue

        cat_slug = cat_slugs[(i - 1) % len(cat_slugs)]
        cat = categories[cat_slug]
        cfg = CATEGORY_DATA[cat_slug]

        base_name, tamil_name = cfg["names"][(i // len(cat_slugs)) % len(cfg["names"])]
        adj = ADJECTIVES[(i // 3) % len(ADJECTIVES)]
        pack = cfg["pack_labels"][i % len(cfg["pack_labels"])]
        name = f"{adj} {base_name} #{i}"
        slug = slugify(f"{adj}-{base_name}-{i}-{sku}")

        min_p, max_p = cfg["price_range"]
        mrp = Decimal(str(rng.randint(min_p, max_p)))
        discount_pct = rng.choice([0, 5, 10, 12, 15, 20, 25, 30])
        selling = (mrp * (Decimal("100") - Decimal(str(discount_pct))) / Decimal("100")).quantize(Decimal("0.01"))
        if selling <= 0:
            selling = mrp

        img_url = cfg["images"][i % len(cfg["images"])]
        stock_qty = 0 if i % 29 == 0 else rng.randint(5, 150)

        product = Product.objects.create(
            name=name,
            tamil_name=f"{tamil_name} ({pack})",
            slug=slug,
            sku=sku,
            barcode=f"8901234{i:06d}",
            short_description=f"Quality {base_name.lower()} ({pack}) ready for fast home delivery.",
            long_description=f"{name} sourced fresh for Kovai Fresh Supermarket load testing. Pack size: {pack}.",
            category=cat,
            brand=rng.choice(brands) if brands else None,
            unit=cfg["unit"],
            weight_or_volume=pack,
            mrp=mrp,
            selling_price=selling,
            gst_percentage=cfg["gst"],
            stock_quantity=stock_qty,
            min_stock_level=10,
            max_order_quantity=10,
            is_active=True,
            is_featured=(i % 12 == 0),
            is_best_seller=(i % 10 == 0),
            is_new_arrival=(i % 8 == 0),
            is_today_deal=(i % 9 == 0),
            is_flash_deal=(i % 16 == 0),
            flash_deal_end=(now + timedelta(days=3)) if i % 16 == 0 else None,
            rating=Decimal(str(round(rng.uniform(3.6, 5.0), 2))),
            review_count=rng.randint(0, 180),
            thumbnail_url=img_url,
        )

        ProductImage.objects.create(
            product=product,
            image_url=img_url,
            alt_text=name,
            is_primary=True,
            display_order=0,
        )
        created_count += 1

    total = Product.objects.count()
    print(f"Created: {created_count}, Already existed: {existing_count}, Total products in DB: {total}")


if __name__ == "__main__":
    seed_products(320)
