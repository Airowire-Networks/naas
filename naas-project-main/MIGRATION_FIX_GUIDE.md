# MIGRATION AND FIX GUIDE

## What Was Fixed

1. **Updated UserSerializer** - Now gracefully handles phone and address fields that may not exist in the database yet
2. **Created user-roles endpoint** - Backend now has `/api/user-roles/` endpoint for managing user roles
3. **Updated CustomUser model** - Added phone and address fields to the model
4. **Added error handling** - auth_login endpoint now has proper error handling
5. **Redesigned Users page** - Modern card-based UI with Internal/External user tabs

## Database Migration

The migration file has been created at: `backend/api/migrations/0003_add_user_fields.py`

To apply it, run:

```bash
cd backend
python manage.py migrate api
```

This will add the following columns to the auth_user table:
- `phone` (CharField, max_length=20, nullable)
- `address` (CharField, max_length=255, nullable)
- Update `department` field to include new choices

## Testing the API

Once the backend is running, test these endpoints:

### 1. Create User
```bash
curl -X POST http://localhost:8000/api/users/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "full_name": "New User",
    "phone": "+1-555-0000",
    "address": "City, State",
    "department": "Operations",
    "enabled": true
  }'
```

### 2. Assign Roles
```bash
curl -X POST http://localhost:8000/api/user-roles/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "USER_ID_FROM_CREATE",
    "roles": ["manager", "user"]
  }'
```

### 3. Get Users
```bash
curl -X GET http://localhost:8000/api/users/ \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Frontend Features

The Users page now has:
- ✅ Modern card-based layout (not tables)
- ✅ Internal Users tab (blue) - admin, manager, user roles
- ✅ External Users tab (amber) - vendor, customer, isp-vendor roles  
- ✅ Search/filter functionality
- ✅ Add/Edit/Delete dialogs
- ✅ Scrollable dialogs with max-height
- ✅ Phone, address, and department fields
- ✅ Role assignment in modal
- ✅ Better error messages

## Known Issues / Workarounds

1. **Phone and Address fields** - Will show empty until migration is applied
2. **User creation** - API will work but phone/address will be ignored until migration is applied
3. **Database schema** - Migration needs to be run to store phone/address permanently

## Next Steps

1. Stop the Django server if it's running
2. Apply the migration: `python manage.py migrate api`
3. Restart the Django server: `python manage.py runserver`
4. The Users page should now work without 500 errors
5. Test creating a user with all fields including phone and address
