#!/usr/bin/env python
"""Update user roles in database"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import CustomUser

# Get all users
users = CustomUser.objects.all()
print(f"Total users: {users.count()}\n")

for u in users:
    print(f"Email: {u.email}, Role: {u.role}")
    
    # Update any airowire user to Management
    if u.email and 'airowire' in u.email.lower():
        u.role = 'Management'
        u.save()
        print(f"  ✓ Updated to Management\n")

print("\nDone! All users updated.")
