from rest_framework import permissions

class HasPermissionCode:
    """DRF permission check using granular perm_code on the User model."""
    def __init__(self, perm_code):
        self.perm_code = perm_code

    def __call__(self):
        class _CustomPerm(permissions.BasePermission):
            def has_permission(self_inner, request, view):
                if not request.user or not request.user.is_authenticated:
                    return False
                return request.user.has_perm_code(self.perm_code)
        return _CustomPerm()

class IsAdminOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.is_staff or request.user.role != 'CUSTOMER'))

class IsDeliveryStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['DELIVERY_EXECUTIVE', 'DELIVERY_MANAGER', 'SUPER_ADMIN', 'STORE_ADMIN'])
