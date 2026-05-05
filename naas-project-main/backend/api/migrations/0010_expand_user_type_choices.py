"""Migration: expand user_type choices with department roles"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0009_replace_role_with_user_type'),
    ]

    operations = [
        migrations.AlterField(
            model_name='customuser',
            name='user_type',
            field=models.CharField(
                choices=[
                    ('admin', 'Admin'),
                    ('operations', 'Operations'),
                    ('finance', 'Finance'),
                    ('project_manager', 'Project Manager'),
                    ('engineering', 'Engineering'),
                    ('vendors', 'Vendors'),
                    ('isp', 'ISP Management'),
                    ('network', 'Network Operations'),
                    ('reports', 'Reports'),
                ],
                default='engineering',
                max_length=20,
            ),
        ),
    ]
