# Generated migration for adding assigned_to_name field

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0022_add_document_permission'),
    ]

    operations = [
        migrations.AddField(
            model_name='siteassignment',
            name='assigned_to_name',
            field=models.CharField(blank=True, help_text='Free-text assignment name', max_length=255, null=True),
        ),
    ]
