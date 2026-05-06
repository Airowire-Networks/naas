#!/usr/bin/env python3
"""
Fix invalid 'user' roles in PostgreSQL database
Converts 'user' role to 'admin' role (change as needed)
"""

import psycopg2
from psycopg2 import sql
import sys

# Database credentials
DB_CONFIG = {
    'host': 'localhost',
    'port': 5432,
    'database': 'naas_db',
    'user': 'naas_user',
    'password': 'naas_password'
}

def connect_db():
    """Connect to PostgreSQL database"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        print("✅ Connected to PostgreSQL successfully!")
        return conn
    except psycopg2.Error as e:
        print(f"❌ Connection failed: {e}")
        sys.exit(1)

def check_invalid_roles(conn):
    """Check for records with invalid 'user' role"""
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT user_id, role FROM public.user_roles WHERE role::text = 'user';")
        records = cursor.fetchall()
        print(f"\n📋 Found {len(records)} records with invalid 'user' role:")
        for user_id, role in records:
            print(f"   - User: {user_id}, Role: {role}")
        return len(records)
    except psycopg2.Error as e:
        print(f"❌ Query failed: {e}")
        return 0
    finally:
        cursor.close()

def show_all_roles(conn):
    """Show current role distribution"""
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT role, COUNT(*) as count FROM public.user_roles GROUP BY role ORDER BY role;")
        records = cursor.fetchall()
        print(f"\n📊 Current role distribution:")
        for role, count in records:
            print(f"   - {role}: {count}")
    except psycopg2.Error as e:
        print(f"❌ Query failed: {e}")
    finally:
        cursor.close()

def fix_user_roles(conn, new_role='admin'):
    """Update 'user' roles to a valid role"""
    cursor = conn.cursor()
    try:
        # Check if the new_role exists in the enum
        cursor.execute(
            "SELECT 1 FROM pg_enum WHERE enumlabel = %s;",
            (new_role,)
        )
        if not cursor.fetchone():
            print(f"❌ Role '{new_role}' does not exist in app_role enum!")
            return False
        
        # Update the roles
        cursor.execute(
            f"UPDATE public.user_roles SET role = %s::public.app_role WHERE role::text = 'user';",
            (new_role,)
        )
        updated = cursor.rowcount
        conn.commit()
        print(f"\n✅ Updated {updated} records from 'user' to '{new_role}'")
        return True
    except psycopg2.Error as e:
        conn.rollback()
        print(f"❌ Update failed: {e}")
        return False
    finally:
        cursor.close()

def main():
    print("=" * 60)
    print("PostgreSQL User Role Fix Script")
    print("=" * 60)
    
    # Connect to database
    conn = connect_db()
    
    try:
        # Check current state
        print("\n1️⃣  Checking for invalid roles...")
        invalid_count = check_invalid_roles(conn)
        
        # Show all roles before fix
        show_all_roles(conn)
        
        if invalid_count == 0:
            print("\n✅ No invalid roles found! Database is clean.")
            return
        
        # Ask user which role to assign
        print("\n2️⃣  Available valid roles: admin, operations, finance, project_manager, engineering, vendors, isp, network, reports")
        new_role = input("Enter the new role (default: admin): ").strip() or 'admin'
        
        # Fix the roles
        print(f"\n3️⃣  Fixing roles (converting 'user' → '{new_role}')...")
        if fix_user_roles(conn, new_role):
            # Show results
            print("\n4️⃣  Verifying fix...")
            check_invalid_roles(conn)
            show_all_roles(conn)
            print("\n🎉 Role migration complete!")
        else:
            print("\n❌ Fix failed. Check your role name and try again.")
            
    finally:
        conn.close()
        print("\n✅ Database connection closed.")

if __name__ == '__main__':
    main()
