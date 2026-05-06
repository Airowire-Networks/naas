# Migration to rename department field to role and update choices

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0006_otpverification_passwordresettoken'),
    ]

    operations = [
        # Step 1: Add the new 'role' field with same data as 'department'
        migrations.AddField(
            model_name='customuser',
            name='role',
            field=models.CharField(
                blank=True,
                choices=[
                    ('Engineering', 'Engineering'),
                    ('Vendor', 'Vendor'),
                    ('Developer', 'Developer'),
                    ('Management', 'Management'),
                    ('Finance', 'Finance'),
                    ('Operations', 'Operations'),
                ],
                max_length=50,
                null=True
            ),
        ),
        # Step 2: Copy data from department to role
        migrations.RunPython(
            code=lambda apps, schema_editor: copy_department_to_role(apps),
            reverse_code=lambda apps, schema_editor: None,
        ),
        # Step 3: Remove the old 'department' field
        migrations.RemoveField(
            model_name='customuser',
            name='department',
        ),
    ]


def copy_department_to_role(apps):
    """Copy data from department field to role field"""
    CustomUser = apps.get_model('api', 'CustomUser')
    
    # Map old department values to new role values
    role_mapping = {
        'PMO': 'Management',
        'Operations': 'Operations',
        'Finance': 'Finance',
        'Management': 'Management',
        'Engineering': 'Engineering',
        'Vendor': 'Vendor',
        'Admin': 'Management',
    }
    
    # Update all users
    for user in CustomUser.objects.all():
        if user.department:
            user.role = role_mapping.get(user.department, user.department)
            user.save()
