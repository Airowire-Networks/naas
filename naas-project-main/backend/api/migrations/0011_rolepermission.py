# Generated migration for RolePermission model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0010_expand_user_type_choices'),
    ]

    operations = [
        migrations.CreateModel(
            name='RolePermission',
            fields=[
                ('role', models.CharField(choices=[('admin', 'Admin'), ('operations', 'Operations'), ('finance', 'Finance'), ('project_manager', 'Project Manager'), ('engineering', 'Engineering'), ('vendors', 'Vendors'), ('isp', 'ISP Management'), ('network', 'Network Operations'), ('reports', 'Reports')], max_length=20, primary_key=True, serialize=False)),
                ('permissions', models.JSONField(blank=True, default=list, help_text='List of permitted URL paths for this role')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name_plural': 'Role Permissions',
                'ordering': ['role'],
            },
        ),
    ]
