from django.apps import AppConfig


class ApiConfig(AppConfig):
    name = 'api'

    def ready(self):
        # Don't auto-migrate - let deploy script handle it
        # This prevents conflicts during app initialization
        
        # Register signal handlers for automatic folder creation
        try:
            from . import signals
        except Exception as e:
            import sys
            print(f"Warning: Failed to import signals: {str(e)}", file=sys.stderr)


