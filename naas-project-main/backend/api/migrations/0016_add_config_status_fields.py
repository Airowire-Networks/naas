# Generated migration for adding config_status fields to SiteAssignment

from django.db import migrations, models
import django.db.models.deletion
from django.conf import settings


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0015_add_store_folder_path'),
    ]

    operations = [
        migrations.AddField(
            model_name='siteassignment',
            name='config_status',
            field=models.CharField(
                choices=[
                    ('Not Started', 'Not Started'),
                    ('In Progress', 'In Progress'),
                    ('Completed', 'Completed'),
                ],
                default='Not Started',
                max_length=50
            ),
        ),
        migrations.AddField(
            model_name='siteassignment',
            name='config_assigned_to',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='config_assignments',
                to=settings.AUTH_USER_MODEL
            ),
        ),
        migrations.AddField(
            model_name='siteassignment',
            name='config_assigned_by',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='config_assignments_made',
                to=settings.AUTH_USER_MODEL
            ),
        ),
        migrations.AddField(
            model_name='siteassignment',
            name='config_deadline_at',
            field=models.DateTimeField(
                blank=True,
                null=True
            ),
        ),
    ]
