from .models import AuditLog

def log_audit_action(action, entity_name, entity_id=None, user=None, changes=None, description='', ip_address=None):
    return AuditLog.objects.create(
        user=user,
        action=action,
        entity_name=entity_name,
        entity_id=str(entity_id) if entity_id else None,
        changes=changes or {},
        description=description,
        ip_address=ip_address
    )

class AuditLogMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        return response
