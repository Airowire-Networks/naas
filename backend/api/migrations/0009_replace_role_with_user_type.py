# Migration: replace 'role' field with 'user_type' (admin/engineering)

from django.db import migrations, models


def migrate_role_to_user_type(apps, schema_editor):
    """Migrate existing roles to user_type: Developer/Management → admin, everything else → engineering"""
    CustomUser = apps.get_model('api', 'CustomUser')
    admin_roles = {'Developer', 'Management'}
    for user in CustomUser.objects.all():
        role = getattr(user, 'role', None) or ''
        user.user_type = 'admin' if role in admin_roles else 'engineering'
        user.save(update_fields=['user_type'])


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0008_rename_api_otpveri_email_idx_api_otpveri_email_a836c9_idx'),
    ]

    operations = [
        # Step 1: Add new user_type field (default engineering so existing rows are valid)
        migrations.AddField(
            model_name='customuser',
            name='user_type',
            field=models.CharField(
                choices=[('admin', 'Admin'), ('engineering', 'Engineering')],
                default='engineering',
                max_length=20,
            ),
        ),
        # Step 2: Populate user_type from existing role values
        migrations.RunPython(migrate_role_to_user_type, migrations.RunPython.noop),
        # Step 3: Remove the old role field
        migrations.RemoveField(
            model_name='customuser',
            name='role',
        ),
    ]
