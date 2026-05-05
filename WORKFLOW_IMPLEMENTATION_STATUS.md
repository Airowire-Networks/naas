# Project Workflow Implementation Status

**Target Date:** April 29, 2026  
**Status:** ⚠️ PARTIALLY IMPLEMENTED - GAPS IDENTIFIED

---

## Complete Workflow Requirements

```
1. PROJECT OPERATIONS (Store Creation)
   ├─ All users can create stores
   ├─ Mandatory fields: store_name, store_code, address, latitude, longitude, poc_name, poc_contact, site_type, floor_plan
   └─ After creation → auto-creates heatmap entry

2. HEATMAP ASSIGNMENT (PMO/Project Operations)
   ├─ Manually assign heatmap to engineer
   ├─ Once assigned → appears in Engineering → My Heatmaps
   └─ Assignment uses assigned_to_name (free-text, no validation)

3. ENGINEERING HEATMAPS (Engineer works on assigned heatmap)
   ├─ Store Name & Store Code: clickable (read-only, links to store details)
   ├─ Deadline: inline editable (Excel-like)
   ├─ AP Count: inline editable (Excel-like)
   ├─ Area: inline editable (Excel-like)
   ├─ Status: dropdown editable
   └─ No dialog popups for editing - direct cell editing only

4. DEVICE CONFIGURATION (Engineer updates config status)
   ├─ Config Status: dropdown
   ├─ Live column: dropdown
   ├─ When Live value selected → popup opens
   ├─ Engineer fills required details in popup
   └─ On completion → back to table

5. PASSIVE VENDOR MODULE
   ├─ Remove: Billing column
   ├─ Add: Actions column with Upload option
   ├─ Click Upload → popup opens
   ├─ Vendor fills details + uploads documents
   ├─ On completion → auto-flows to Finance module
   └─ Data auto-populates in Finance (no manual entry needed)

6. FINANCE MODULE
   ├─ Read-only view of completed vendor submissions
   ├─ Data pre-populated from Vendor module
   ├─ Finance validates and processes
   └─ No duplicate data entry
```

---

## Implementation Status by Module

### ✅ 1. PROJECT OPERATIONS - Store Creation (COMPLETE)
- [x] AddStore.tsx exists and fully functional
- [x] All mandatory fields implemented
- [x] Store creation successful
- [x] Auto-creates heatmap entry
- **Current State:** READY

---

### ✅ 2. HEATMAP ASSIGNMENT (PMO/Project Operations) (COMPLETE)
- [x] ProjectOperationsHeatmap.tsx handles assignment
- [x] Free-text assignment (assigned_to_name) implemented
- [x] Backend migration applied (assigned_to_name field added)
- [x] Heatmap appears in My Heatmaps after assignment
- **Current State:** READY

---

### ⚠️ 3. ENGINEERING HEATMAPS (Engineer works on heatmap) (PARTIAL)

**Current Implementation (MyHeatmaps.tsx):**
```
Store Name      | Floor Plan | Deadline    | AP Count | Area      | Status    | Upload
Store + Code    | Link       | Text (RO)   | Circles  | Text (RO) | Dropdown ✓ | Icon
(Not clickable) |            | (Not editable)|(Not editable)|(Not editable)| Editable |
```

**Required Implementation:**
```
Store Name      | Floor Plan | Deadline    | AP Count | Area      | Status    | Upload
Store + Code    | Link       | Input Field | Input    | Input     | Dropdown ✓ | Icon
(Clickable) ✓   |            | (Inline) ✗  | (Inline) | (Inline)  | Editable ✓ | ✓
```

**Gaps to Fix:**
- ❌ Store Name/Code NOT clickable (should link to store details page)
- ❌ Deadline NOT inline editable (currently text only)
- ❌ AP Count NOT inline editable (currently text only)
- ❌ Area NOT inline editable (currently text only)
- ✅ Status IS dropdown editable (CORRECT)
- ✅ Upload icon functional (CORRECT)

**Action Required:**
1. Add inline cell editing to Deadline, AP Count, Area columns
2. Make Store Name/Code clickable (links to store details)
3. Implement Excel-like editing (direct typing, Enter to save, Escape to cancel)

---

### ⚠️ 4. DEVICE CONFIGURATION (PARTIAL)

**Current Status:**
- [x] EngineerDeviceConfigurations.tsx exists
- [x] Config Status dropdown exists
- ❓ Live column implementation status - NEEDS VERIFICATION
- ❓ Popup dialog for Live column - NEEDS VERIFICATION

**Action Required:**
- Verify Live column dropdown behavior
- Verify popup opens when value selected
- Verify required details popup functionality

---

### ❌ 5. PASSIVE VENDOR MODULE (NOT VERIFIED)

**Current Status:**
- ❓ vendorsPassive.tsx or similar exists
- ❓ Billing column exists - NEEDS REMOVAL
- ❓ Actions column with Upload - NEEDS VERIFICATION
- ❓ Upload popup with document upload - NEEDS VERIFICATION
- ❓ Auto-flow to Finance - NEEDS VERIFICATION

**Action Required:**
- Search for passive vendor module
- Remove billing column if exists
- Verify Upload action opens popup
- Verify document upload functionality
- Verify data flows to Finance module

---

### ❌ 6. FINANCE MODULE (NOT VERIFIED)

**Current Status:**
- ❓ Finance module exists at /finance or similar
- ❓ Shows completed vendor activities
- ❓ Pre-populated data from vendor module
- ❓ Financial validation workflow

**Action Required:**
- Verify Finance module structure
- Verify data auto-populates from Vendor module
- Verify no manual data entry is needed
- Verify auto-flow from Passive Vendor works end-to-end

---

## Priority Fixes (In Order of Importance)

### URGENT - Blocking User Workflow
1. **Engineering Heatmaps: Add inline editing**
   - File: `src/pages/MyHeatmaps.tsx`
   - Make Deadline, AP Count, Area editable
   - Make Store Name clickable

2. **Verify Device Configuration Live Column**
   - File: `src/pages/EngineerDeviceConfigurations.tsx`
   - Confirm popup behavior

### HIGH - Feature Complete
3. **Verify Passive Vendor Module**
   - File: `src/pages/vendorsPassive.tsx`
   - Remove billing, verify upload + auto-flow

4. **Verify Finance Module**
   - File: `src/pages/Finance.tsx` or similar
   - Confirm auto-population from vendor data

---

## Technical Details

### Backend Changes Made (✅ COMPLETED)
- Added `assigned_to_name` field to SiteAssignment model
- Migration 0023 applied: `Add assigned_to_name column`
- Backend accepts free-text assignment without user validation

### Frontend Changes Made (✅ COMPLETED)
- ProjectOperationsHeatmap.tsx: Replaced dropdown with text input
- Shows typed name in "Engineer" column (no longer says "Unassigned")
- Removed `loadEngUsers()` orphaned function call

### Frontend Changes Still Needed (⏳ TODO)
- MyHeatmaps.tsx: Add inline cell editing (Excel-like)
- MyHeatmaps.tsx: Make Store Name clickable (link to details)
- Verify all downstream modules use correct data fields

---

## Implementation Checklist

```
ENGINEERING HEATMAPS (Priority: URGENT)
  [ ] Add inline editing to Deadline column
  [ ] Add inline editing to AP Count column
  [ ] Add inline editing to Area column
  [ ] Make Store Name/Code clickable
  [ ] Auto-save on Enter key
  [ ] Cancel edit on Escape key
  [ ] Show edit indicator (cursor, highlight, etc.)

DEVICE CONFIGURATION (Priority: HIGH)
  [ ] Verify Live column dropdown opens popup
  [ ] Verify popup shows required detail fields
  [ ] Verify data saves on completion
  [ ] Verify back to table after completion

PASSIVE VENDOR (Priority: HIGH)
  [ ] Remove Billing column
  [ ] Verify Upload action opens popup
  [ ] Verify upload + details entry works
  [ ] Verify data flows to Finance (auto-creates Finance entry)
  [ ] Verify completion marks as ready for Finance

FINANCE (Priority: HIGH)
  [ ] Verify Finance module shows vendor submissions
  [ ] Verify data auto-populated (not empty)
  [ ] Verify Finance user can validate/process
  [ ] Verify no manual re-entry of vendor data
  [ ] Verify end-to-end flow works

END-TO-END TESTING (Priority: URGENT)
  [ ] Create store → heatmap auto-created
  [ ] Assign heatmap → appears in My Heatmaps
  [ ] Edit heatmap inline → saves correctly
  [ ] Update device config → reflects in status
  [ ] Upload vendor docs → appears in Finance
  [ ] Finance validates → completes cycle
```

---

## Files to Modify

### Frontend
- `src/pages/MyHeatmaps.tsx` - Add inline editing
- `src/pages/EngineerDeviceConfigurations.tsx` - Verify Live column
- `src/pages/vendorsPassive.tsx` - Remove billing, verify upload
- `src/pages/Finance.tsx` - Verify auto-population

### Backend
- Verify SiteAssignment API returns assigned_to_name correctly
- Verify vendor/passive module creates Finance entries on completion
- Verify Finance API filters by vendor submissions

---

## Next Steps

1. **Immediate:** Fix Engineering Heatmaps inline editing (BLOCKING)
2. **Then:** Verify Device Configuration Live popup
3. **Then:** Verify Passive Vendor to Finance data flow
4. **Finally:** End-to-end testing of complete workflow

