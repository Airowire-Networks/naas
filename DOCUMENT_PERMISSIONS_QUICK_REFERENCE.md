# Document Permissions - Quick Reference

## 🚀 Quick Start

### 1. Database Migration
```bash
cd backend
python manage.py migrate
```

### 2. Seed Default Permissions  
```bash
python seed_document_permissions.py
```

### 3. Access UI
1. Admin → Settings → Document Permissions
2. Configure permissions per role
3. Save changes

---

## 📊 Permission Matrix at a Glance

```
Admin        ✓ ✓ ✓ ✓ ✓
Engineering  ✓ ✓ ✓ ✓ ✓
PM           ✓ ✓ ✓ ✓ ✓
Vendors      ✓ ✓ ✓ ✗ ✓
ISP          ✓ ✓ ✓ ✗ ✓
Network      ✓ ✓ ✓ ✗ ✓
Operations   ✓ ✗ ✗ ✗ ✗
Finance      ✓ ✗ ✗ ✗ ✗
Reports      ✓ ✗ ✗ ✗ ✗
           View Upload Edit Delete Download
```

---

## 🛠️ Implementation Files

### Backend
- `models.py` - DocumentPermission model
- `views.py` - document_permissions endpoint
- `serializers.py` - DocumentPermissionSerializer
- `urls.py` - Route mapping
- `seed_document_permissions.py` - Initialize permissions

### Frontend
- `DocumentPermissions.tsx` - Admin UI component
- `documentPermissions.ts` - Permission helper functions
- `App.tsx` - Route configuration
- `rbac.ts` - Menu integration
- `AppSidebar.tsx` - Icon mapping

### Documentation
- `DOCUMENT_PERMISSIONS_GUIDE.md` - Full guide
- `DOCUMENT_PERMISSIONS_IMPLEMENTATION.md` - Implementation details
- `DOCUMENT_PERMISSIONS_QUICK_REFERENCE.md` - This file

---

## 🔧 API Usage

### Get All Permissions
```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:8000/api/documents/permissions/
```

### Update Permissions
```bash
curl -X PATCH \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"finance": {"upload": true, "delete": true}}' \
  http://localhost:8000/api/documents/permissions/
```

---

## 💻 Frontend Usage

### Check Permission
```typescript
import { hasDocumentPermission } from '@/lib/documentPermissions';

const canUpload = hasDocumentPermission(userType, 'upload', permissions);

if (canUpload) {
  // Show upload button
}
```

### Get Description
```typescript
import { getPermissionDescription } from '@/lib/documentPermissions';

const desc = getPermissionDescription('finance', permissions);
// Output: "View only"
```

### Get All Allowed Operations
```typescript
import { getAllowedOperations } from '@/lib/documentPermissions';

const allowed = getAllowedOperations('vendors', permissions);
// Output: ['view', 'upload', 'edit', 'download']
```

---

## 📋 Operations

| Icon | Operation | Permission | Default Roles |
|------|-----------|-----------|---------------|
| 👁️ | View | READ | All |
| 📤 | Upload/Create | CREATE | Admin, Engineering, PM, Vendors, ISP, Network |
| ✏️ | Edit | UPDATE | Admin, Engineering, PM, Vendors, ISP, Network |
| 🗑️ | Delete | DELETE | Admin, Engineering, PM |
| 📥 | Download | EXPORT | All |

---

## ✅ Checklist

### Setup
- [ ] Migration run successfully
- [ ] Default permissions seeded
- [ ] Frontend routes configured
- [ ] Menu item visible for admin

### Testing
- [ ] Admin can access Document Permissions page
- [ ] Permissions matrix displays correctly
- [ ] Can enable/disable permissions
- [ ] Changes save to database
- [ ] Changes take effect immediately

### Deployment
- [ ] Database migration included in deployment
- [ ] Seed script run on deployment
- [ ] Frontend build includes new component
- [ ] Backend endpoints working
- [ ] API documentation updated

---

## 🚨 Common Issues

| Issue | Solution |
|-------|----------|
| Table not found | Run `python manage.py migrate` |
| Page returns 404 | Check route in App.tsx |
| Permissions not saving | Verify user is admin |
| API returns 401 | Check token in Authorization header |
| UI doesn't update | Clear browser cache, hard refresh |

---

## 📈 Database Schema

```sql
CREATE TABLE api_documentpermission (
  id INTEGER PRIMARY KEY,
  role VARCHAR(20) NOT NULL,
  operation VARCHAR(20) NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(role, operation)
);

-- Indexes for performance
CREATE INDEX idx_role ON api_documentpermission(role);
CREATE INDEX idx_operation ON api_documentpermission(operation);
```

---

## 🔐 Security Notes

- ✅ Only admins can access Document Permissions page
- ✅ Only admins can modify permissions
- ✅ Permissions checked at folder level via FolderPermission
- ✅ Add backend validation for additional security
- ✅ Consider audit logging for permission changes

---

## 🎯 Next Steps

### Phase 1 (Current)
- [x] Permission matrix UI
- [x] Database storage
- [x] API endpoints
- [x] Default permissions

### Phase 2 (Optional)
- [ ] Backend enforcement in document operations
- [ ] Frontend permission checks in Documents.tsx
- [ ] Audit log for permission changes
- [ ] per-folder permission overrides
- [ ] Permission templates/presets

### Phase 3 (Advanced)
- [ ] Time-based permissions
- [ ] Document-level permissions
- [ ] Group permissions
- [ ] Delegation model

---

## 📞 Support

For issues:
1. Check `DOCUMENT_PERMISSIONS_GUIDE.md` troubleshooting section
2. Review API response for error details
3. Check browser console logs
4. Check Django logs: `python manage.py runserver`

---

## 📚 Related Docs

- [DOCUMENT_PERMISSIONS_GUIDE.md](./DOCUMENT_PERMISSIONS_GUIDE.md) - Full implementation guide
- [DOCUMENT_PERMISSIONS_IMPLEMENTATION.md](./DOCUMENT_PERMISSIONS_IMPLEMENTATION.md) - Technical details
- [DOCUMENT_FOLDER_MANAGEMENT_SYSTEM.md](./DOCUMENT_FOLDER_MANAGEMENT_SYSTEM.md) - Folder structure
- [ROLE_BASED_ROUTING_IMPLEMENTATION.md](./ROLE_BASED_ROUTING_IMPLEMENTATION.md) - Role system

---

## 📊 Statistics

- **9 Roles** configured
- **5 Operations** (View, Upload, Edit, Delete, Download)
- **45 Permission Records** (9 × 5)
- **1 New Model** (DocumentPermission)
- **2 Utility Files** (React component + helper functions)
- **3 Documentation Files** (Guide + Implementation + Quick Reference)

---

## 🎓 Learning Resources

### Permission Pattern
This implementation follows the **Role-Based Access Control (RBAC)** pattern with:
- Global role definitions
- Operation-based permissions (not resource-based)
- Matrix configuration UI
- Database persistence
- API enforcement

### Similar Systems
- Zoho CRM - Permission matrix
- Asana - Role-based workspace controls
- GitLab - Role-based repository access
- Jira - Role-based project permissions

---

Version: 1.0 | Last Updated: April 28, 2026
