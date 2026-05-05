from django.core.management.base import BaseCommand
from api.models import CustomUser


class Command(BaseCommand):
    help = 'Create or reset the default engineering user'

    def add_arguments(self, parser):
        parser.add_argument('--email', default='engineer@airowire.com')
        parser.add_argument('--password', default='Engineer@1234')
        parser.add_argument('--name', default='Engineer User')

    def handle(self, *args, **options):
        email = options['email']
        password = options['password']
        full_name = options['name']

        if CustomUser.objects.filter(email=email).exists():
            user = CustomUser.objects.get(email=email)
            user.set_password(password)
            user.user_type = 'engineering'
            user.is_active = True
            user.is_staff = False
            user.is_superuser = False
            user.save()
            self.stdout.write(self.style.WARNING(f'User {email} already exists — updated to engineering type.'))
        else:
            parts = full_name.split(' ', 1)
            base_username = email.split('@')[0]
            username = base_username
            counter = 1
            while CustomUser.objects.filter(username=username).exists():
                username = f"{base_username}{counter}"
                counter += 1

            CustomUser.objects.create_user(
                email=email,
                username=username,
                password=password,
                first_name=parts[0],
                last_name=parts[1] if len(parts) > 1 else '',
                user_type='engineering',
                is_staff=False,
                is_superuser=False,
            )
            self.stdout.write(self.style.SUCCESS(f'Created engineering user: {email}'))

        self.stdout.write(self.style.SUCCESS('\nEngineering login credentials:'))
        self.stdout.write(f'  Email:    {email}')
        self.stdout.write(f'  Password: {password}')
