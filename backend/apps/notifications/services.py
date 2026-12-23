from .models import Notification, NotificationChannel

class NotificationService:
    @staticmethod
    def send_notification(user, title, message, channel=NotificationChannel.IN_APP, action_url=''):
        notif = Notification.objects.create(
            user=user,
            title=title,
            message=message,
            channel=channel,
            action_url=action_url
        )
        # In production with Celery, async tasks can dispatch Email/SMS/WhatsApp here
        return notif
