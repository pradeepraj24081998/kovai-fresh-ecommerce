from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
import uuid

class RoleChoices(models.TextChoices):
    SUPER_ADMIN = 'SUPER_ADMIN', 'Super Admin'
    STORE_ADMIN = 'STORE_ADMIN', 'Store Admin'
    STORE_MANAGER = 'STORE_MANAGER', 'Store Manager'
    INVENTORY_MANAGER = 'INVENTORY_MANAGER', 'Inventory Manager'
    ORDER_MANAGER = 'ORDER_MANAGER', 'Order Manager'
    DELIVERY_MANAGER = 'DELIVERY_MANAGER', 'Delivery Manager'
    DELIVERY_EXECUTIVE = 'DELIVERY_EXECUTIVE', 'Delivery Executive'
    CUSTOMER_SUPPORT = 'CUSTOMER_SUPPORT', 'Customer Support'
    CUSTOMER = 'CUSTOMER', 'Customer'

ROLE_PERMISSIONS = {
    RoleChoices.SUPER_ADMIN: ['*'],
    RoleChoices.STORE_ADMIN: [
        'inventory.*', 'orders.*', 'delivery.*', 'reports.*', 'settings.*', 'customers.*', 'promotions.*'
    ],
    RoleChoices.STORE_MANAGER: [
        'inventory.*', 'orders.*', 'delivery.*', 'reports.view', 'customers.view', 'promotions.*'
    ],
    RoleChoices.INVENTORY_MANAGER: [
        'inventory.view', 'inventory.create', 'inventory.update', 'inventory.delete', 'catalog.*'
    ],
    RoleChoices.ORDER_MANAGER: [
        'orders.view', 'orders.update', 'orders.cancel', 'delivery.view'
    ],
    RoleChoices.DELIVERY_MANAGER: [
        'delivery.assign', 'delivery.track', 'delivery.update_status', 'orders.view'
    ],
    RoleChoices.DELIVERY_EXECUTIVE: [
        'delivery.view_assigned', 'delivery.update_status', 'orders.view_assigned'
    ],
    RoleChoices.CUSTOMER_SUPPORT: [
        'orders.view', 'customers.view', 'support.*'
    ],
    RoleChoices.CUSTOMER: [
        'customer.access'
    ],
}

class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")
        email = self.normalize_email(email).lower()
        role = extra_fields.pop('role', RoleChoices.CUSTOMER)
        user = self.model(email=email, role=role, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', RoleChoices.SUPER_ADMIN)
        return self.create_user(email, password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    phone = models.CharField(max_length=15, blank=True, null=True, db_index=True)
    first_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100, blank=True)
    role = models.CharField(max_length=30, choices=RoleChoices.choices, default=RoleChoices.CUSTOMER, db_index=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = CustomUserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    class Meta:
        ordering = ['-created_at']

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.email

    def has_perm_code(self, perm_code):
        if self.is_superuser or self.role == RoleChoices.SUPER_ADMIN:
            return True
        perms = ROLE_PERMISSIONS.get(self.role, [])
        if '*' in perms:
            return True
        domain = perm_code.split('.')[0] if '.' in perm_code else perm_code
        if f"{domain}.*" in perms or perm_code in perms:
            return True
        return False
