# Generated migration for document folder structure

from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0016_add_config_status_fields'),
    ]

    operations = [
        # Create DocumentFolder model
        migrations.CreateModel(
            name='DocumentFolder',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('store_code', models.CharField(max_length=50)),
                ('folder_name', models.CharField(max_length=255)),
                ('folder_type', models.CharField(choices=[('internal', 'Internal'), ('vendor', 'Vendor'), ('isp', 'ISP'), ('passive', 'Passive'), ('other', 'Other')], default='other', max_length=20)),
                ('folder_path', models.CharField(max_length=500)),
                ('vendor_type', models.CharField(blank=True, max_length=50, null=True)),
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('parent_folder', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='subfolders', to='api.documentfolder')),
            ],
            options={
                'ordering': ['folder_path'],
                'unique_together': {('store_code', 'folder_path')},
            },
        ),
        
        # Create FolderPermission model
        migrations.CreateModel(
            name='FolderPermission',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('user_type', models.CharField(max_length=20)),
                ('permission', models.CharField(choices=[('view', 'View'), ('edit', 'Edit'), ('admin', 'Admin')], max_length=20)),
                ('folder', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='permissions', to='api.documentfolder')),
            ],
            options={
                'unique_together': {('folder', 'user_type', 'permission')},
            },
        ),
        
        # Add new fields to Document model
        migrations.AddField(
            model_name='document',
            name='document_type',
            field=models.CharField(blank=True, default='general', max_length=50),
        ),
        migrations.AddField(
            model_name='document',
            name='folder',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='documents', to='api.documentfolder'),
        ),
    ]
