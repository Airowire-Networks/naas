"""
Management command to retroactively populate assigned_to FK for existing assignments.

This fixes assignments that have assigned_to_name (free text) but assigned_to (FK) is NULL.
Uses the same name resolution logic as perform_create() in SiteAssignmentViewSet.
"""

from django.core.management.base import BaseCommand
from django.db.models import Q
from api.models import SiteAssignment, CustomUser


class Command(BaseCommand):
    help = 'Fix assignment FK linkage by resolving assigned_to_name to assigned_to user ID'

    def handle(self, *args, **options):
        # Find all assignments with assigned_to_name but NULL assigned_to
        assignments_to_fix = SiteAssignment.objects.filter(
            assigned_to_name__isnull=False,
            assigned_to_name__gt='',  # not empty
            assigned_to__isnull=True  # FK is NULL
        )

        total = assignments_to_fix.count()
        if total == 0:
            self.stdout.write(self.style.SUCCESS('✓ No assignments to fix. All have FK populated.'))
            return

        self.stdout.write(f'Found {total} assignments to fix...')

        fixed = 0
        skipped = 0

        for assignment in assignments_to_fix:
            assigned_to_name = assignment.assigned_to_name.strip().lower()

            # Try to resolve the name to a user
            resolved_user = None

            # Try 1: Exact email match (case-insensitive)
            resolved_user = CustomUser.objects.filter(
                email__iexact=assigned_to_name
            ).first()

            # Try 2: Exact first name or last name match
            if not resolved_user:
                resolved_user = CustomUser.objects.filter(
                    Q(first_name__iexact=assigned_to_name) |
                    Q(last_name__iexact=assigned_to_name)
                ).first()

            # Try 3: Full name match (first_name + last_name)
            if not resolved_user:
                parts = assigned_to_name.split()
                if len(parts) >= 2:
                    resolved_user = CustomUser.objects.filter(
                        first_name__iexact=parts[0],
                        last_name__iexact=parts[-1]
                    ).first()

            # Try 4: Email prefix match - check if name is contained in email prefix
            # Example: "bharati" matches "bharati.s@airowire.com"
            if not resolved_user:
                all_users = CustomUser.objects.all()
                for user in all_users:
                    email_prefix = user.email.split('@')[0].lower()
                    # Check if assigned name matches the email prefix or is part of it
                    if assigned_to_name in email_prefix or email_prefix.startswith(assigned_to_name):
                        resolved_user = user
                        break

            if resolved_user:
                assignment.assigned_to = resolved_user
                assignment.save()
                fixed += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f'✓ Fixed: {assignment.store_code} - '
                        f'"{assignment.assigned_to_name.strip()}" → {resolved_user.email}'
                    )
                )
            else:
                skipped += 1
                self.stdout.write(
                    self.style.WARNING(
                        f'⊘ Skipped: {assignment.store_code} - '
                        f'"{assignment.assigned_to_name.strip()}" (no matching user found)'
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'\n✓ Complete!\n'
                f'  Total to fix: {total}\n'
                f'  Fixed: {fixed}\n'
                f'  Skipped: {skipped}'
            )
        )
