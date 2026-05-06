from django.core.management.base import BaseCommand
from django.core.management import call_command
from api.models import CustomUser


class Command(BaseCommand):
    help = 'Initialize the application: run migrations and seed default users'

    def handle(self, *args, **options):
        # ── Step 1: Migrate ───────────────────────────────────────────
        self.stdout.write(self.style.SUCCESS('[1/3] Running database migrations...'))
        try:
            call_command('migrate', '--noinput', verbosity=0)
            self.stdout.write(self.style.SUCCESS('[OK] Migrations applied'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Migration failed: {e}'))
            return

        # ── Step 2: Admin user ────────────────────────────────────────
        self.stdout.write(self.style.SUCCESS('[2/3] Setting up admin user...'))
        try:
            admin_email = 'admin@airowire.com'
            admin_password = 'Admin@1234'

            if CustomUser.objects.filter(email=admin_email).exists():
                user = CustomUser.objects.get(email=admin_email)
                user.set_password(admin_password)
                user.user_type = 'admin'
                user.is_staff = True
                user.is_superuser = True
                user.save()
                self.stdout.write(self.style.WARNING('Admin user already exists — updated.'))
            else:
                CustomUser.objects.create_user(
                    email=admin_email,
                    username='admin',
                    password=admin_password,
                    is_staff=True,
                    is_superuser=True,
                    first_name='Admin',
                    last_name='User',
                    user_type='admin',
                )
                self.stdout.write(self.style.SUCCESS(f'Created admin user: {admin_email}'))
            self.stdout.write(self.style.SUCCESS('[OK] Admin user ready'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Admin creation failed: {e}'))
            return

        # ── Step 3: Engineering user ──────────────────────────────────
        self.stdout.write(self.style.SUCCESS('[3/3] Setting up engineering user...'))
        try:
            eng_email = 'engineer@airowire.com'
            eng_password = 'Engineer@1234'

            if CustomUser.objects.filter(email=eng_email).exists():
                user = CustomUser.objects.get(email=eng_email)
                user.set_password(eng_password)
                user.user_type = 'engineering'
                user.is_active = True
                user.save()
                self.stdout.write(self.style.WARNING('Engineering user already exists — updated.'))
            else:
                CustomUser.objects.create_user(
                    email=eng_email,
                    username='engineer',
                    password=eng_password,
                    first_name='Engineer',
                    last_name='User',
                    user_type='engineering',
                )
                self.stdout.write(self.style.SUCCESS(f'Created engineering user: {eng_email}'))
            self.stdout.write(self.style.SUCCESS('[OK] Engineering user ready'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Engineering user creation failed: {e}'))
            return

        self.stdout.write(self.style.SUCCESS('\n=== Initialization complete ===')
        )
        self.stdout.write(
            '\n  Admin      : admin@airowire.com     / Admin@1234'
            '\n  Engineering: engineer@airowire.com  / Engineer@1234\n'
        )

