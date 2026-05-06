# Generated migration for adding store_folder_path field

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0014_add_store_poc_location_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='store',
            name='store_folder_path',
            field=models.CharField(
                blank=True,
                help_text='Path to store folder in database',
                max_length=500,
                null=True
            ),
        ),
    ]
