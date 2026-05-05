# Engineering Configuration Status - Quick Start

## For Managers

### View All Configuration Statuses
1. Go to **Device Configurations** page
2. Look at the **Config** column
3. Each store shows its current status as a badge (Not Started / In Progress / Completed)

### Update Configuration Status
1. Go to **Device Configurations** page
2. Click the status dropdown in any row's **Config** column
3. Select new status from dropdown
4. Status updates immediately (no save button needed)
5. Page refreshes to show latest data

### Track Progress
- **Gray Badge** = Not Started (needs to begin)
- **Blue Badge** = In Progress (actively being worked on)
- **Green Badge** = Completed (work finished)

---

## For Engineers

### View Your Assigned Configurations
1. Go to **My Device Configurations** page
2. See all sites assigned to you
3. **Config Status** column shows current status for each site

### Update Your Configuration Status
1. Find your assignment in the table
2. Click the status dropdown in **Config Status** column
3. Select appropriate status:
   - **In Progress** - When you start working
   - **Completed** - When work is finished
4. Status updates instantly

### Mark Configuration As Complete
- Click status dropdown and select **Completed**
- Device inventory updates automatically
- Manager sees status change immediately

---

## Status Meanings

| Status | Meaning | Who Sets It |
|--------|---------|-----------|
| **Not Started** | Configuration work has not begun | Default / Manager / Engineer |
| **In Progress** | Configuration work is actively being done | Manager / Assigned Engineer |
| **Completed** | Configuration work is finished and verified | Manager / Assigned Engineer |

---

## Real-Time Updates

✅ **What updates immediately:**
- Page where you change status (own page)
- Other users see update when they refresh

⚠️ **What requires page refresh:**
- Other pages (Dashboard, Reports) need refresh to see status changes
- This is normal - updates happen when pages reload

---

## Error Messages

### "Permission Denied"
- You cannot change status for configurations not assigned to you
- Only Managers or the assigned engineer can update

### "Invalid Status"
- You selected an invalid status value
- Only use: Not Started, In Progress, or Completed

### "Failed to Update"
- Check your internet connection
- Try again in a moment
- Contact IT if problem persists

---

## API Endpoint (for developers)

**Update configuration status:**
```
PATCH /api/site-assignments/{site_id}/update_config_status/
{
  "config_status": "In Progress"
}
```

**Valid statuses:**
- "Not Started"
- "In Progress"  
- "Completed"

---

## Tips & Tricks

1. **Bulk Status Changes:** Each configuration updates individually (no bulk action yet)
2. **Deadline Tracking:** Deadline displays in the table so you know urgency
3. **Team Coordination:** Share status with team via Dashboard's statistics
4. **Progress Tracking:** Completed badges rise to top of manager's list for better visibility

---

## Troubleshooting

**Status dropdown not working?**
- Refresh page (F5)
- Check if you have permission (manager/operations/assigned engineer)
- Check browser console for errors

**Status not saving?**
- Ensure internet connection is active
- Verify you're logged in
- Check if token expired (logout and login again)

**Status doesn't show in other pages?**
- Refresh those pages to see latest updates
- Cross-page sync requires page reload

---

## Support

For issues or questions:
- Check this guide first
- Contact Project Manager for workflow questions
- Contact IT support for technical issues
