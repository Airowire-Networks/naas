from django.core.management.base import BaseCommand
from api.models import CustomUser


class Command(BaseCommand):
    help = 'Create or reset the admin user for the NaaS platform'

    def add_arguments(self, parser):
        parser.add_argument('--email', default='admin@airowire.com')
        parser.add_argument('--password', default='Admin@1234')
        parser.add_argument('--name', default='Admin User')

    def handle(self, *args, **options):
        email = options['email']
        password = options['password']
        full_name = options['name']

        if CustomUser.objects.filter(email=email).exists():
            user = CustomUser.objects.get(email=email)
            user.set_password(password)
            user.user_type = 'admin'
            user.is_active = True
            user.is_staff = True
            user.is_superuser = True
            user.save()
            self.stdout.write(self.style.WARNING(f'User {email} already exists — updated to admin, password reset.'))
        else:
            parts = full_name.split(' ', 1)
            base_username = email.split('@')[0]
            username = base_username
            counter = 1
            while CustomUser.objects.filter(username=username).exists():
                username = f"{base_username}{counter}"
                counter += 1

            user = CustomUser.objects.create_user(
                email=email,
                username=username,
                password=password,
                first_name=parts[0],
                last_name=parts[1] if len(parts) > 1 else '',
                user_type='admin',
                is_staff=True,
                is_superuser=True,
            )
            self.stdout.write(self.style.SUCCESS(f'Created admin user: {email}'))

        self.stdout.write(self.style.SUCCESS(f'\nAdmin login credentials:'))
        self.stdout.write(f'  Email:    {email}')
        self.stdout.write(f'  Password: {password}')

