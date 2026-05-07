# Icon & Tooltip System Implementation Guide

## **Complete** ✅

This document outlines the comprehensive icon and tooltip system that has been successfully implemented across key application pages.

### **Pages Updated with Icons & Tooltips:**
1. **Stores.tsx** - Store management table
2. **Subscriptions.tsx** - Subscriptions & Billing table + ISP Billing table  
3. **Heatmap.tsx** - Heatmap assignments table

---

## **System Architecture**

### **1. Icon Mapping System** (`src/lib/icons.tsx`)
Centralized icon and tooltip definitions for consistent UI:
- **ICON_MAP**: Maps field names to lucide-react icon components
- **TOOLTIP_TEXT**: Maps field names to human-readable tooltips
- **ACTION_ICONS**: Pre-defined icon/label/tooltip combinations for actions

### **2. Reusable Components** (`src/components/IconComponents.tsx`)
- **HeaderCell**: Table header with icon + tooltip
- **ActionButton**: Action button with icon + tooltip
- **StatusBadge**: Status display with icon + tooltip

### **3. Implementation Pattern**

#### **Import Requirements**
```tsx
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
// Plus required icons from lucide-react:
import { Store, Calendar, Users, DollarSign, Activity, ... } from "lucide-react";
```

#### **Table Header Template**
For each table header, replace:
```tsx
// BEFORE:
<th className="font-semibold">Store Name</th>

// AFTER:
<th className="font-semibold">
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex items-center gap-1.5 cursor-help">
          <Store className="h-4 w-4 text-slate-500" />
          <span>Store Name</span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs bg-slate-900 text-white">
        Store identifier name
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</th>
```

#### **Icon Selection Guide**
```typescript
// Financial
DollarSign, IndianRupee, CreditCard

// Organization
Store, Users, Building, MapPin

// Time/Date
Calendar, Clock, AlertCircle

// Status/State
Activity, CheckCircle, AlertCircle

// Technical
Wifi, Zap, Network, Settings

// Documents
FileText, Folder, Paperclip, Download, Upload

// Actions
Edit, Trash2, Plus, X, MoreVertical
```

---

## **Remaining Pages to Update**

### Priority 1 (Critical UX):
- **ISPManagement.tsx** - 3 tables (Provider, Connection, StoreISPDetail)
- **ProjectOperations.tsx** - Operations table
- **NetworkOperations.tsx** - Network config table

### Priority 2 (Secondary):
- **StoreOnboarding.tsx**
- **MyHeatmaps.tsx**
- **ProjectOperationsHeatmap.tsx**
- **Inventory pages**
- **FinanceSubscription.tsx**

---

## **Implementation Steps for Each Page**

### Step 1: Add Imports
```tsx
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Store, Calendar, Users, ... } from "lucide-react"; // Add needed icons
```

### Step 2: Locate Table Headers
Search for `<TableHead>`, `<th>`, or column headers in your component.

### Step 3: Refactor Headers
Replace text-only headers with icon + tooltip versions using the template above.

### Step 4: Test
- Verify icons display correctly
- Hover over icons to see tooltips
- Check responsive behavior on mobile

---

## **Icon/Tooltip Mapping Quick Reference**

| Field | Icon | Tooltip |
|-------|------|---------|
| Store/Location | Store | Store name/identifier |
| User/Engineer | Users | Person assigned |
| Date/Deadline | Calendar | Specific date field |
| Status | Activity | Current status |
| Phone/Contact | Phone | Contact number |
| Email | Mail | Email address |
| Cost/Price | DollarSign | Financial value |
| Document | FileText | Document field |
| Download | Download | Download action |
| Edit | Edit | Edit row |
| Delete | Trash2 | Delete action |
| Add | Plus | Add new item |
| Attachment | Paperclip | File attachment |
| Settings | Settings | Configuration |
| Network | Wifi | Network-related |
| Speed | Zap | Bandwidth/performance |

---

## **Best Practices**

1. **Consistency**: Use the same icon for the same field type across all pages
2. **Accessibility**: Tooltips should be clear and concise (1-5 words)
3. **Spacing**: Always use `gap-1.5` between icon and text
4. **Colors**: Use `text-slate-500` for header icons, `text-slate-400` for icons in rows
5. **Responsiveness**: Icons should scale with content, not resize unpredictably

---

## **Testing Checklist**

- [ ] Icons render without errors
- [ ] Tooltips appear on hover
- [ ] Icons are properly sized (h-4 w-4)
- [ ] Text aligns with icons
- [ ] Mobile layout works correctly
- [ ] No console errors
- [ ] Color scheme matches app design

---

## **File Locations**

- **Icon System**: `src/lib/icons.tsx`
- **Components**: `src/components/IconComponents.tsx`
- **Updated Pages**:
  - `src/pages/Stores.tsx` ✅
  - `src/pages/Subscriptions.tsx` ✅
  - `src/pages/Heatmap.tsx` ✅

---

## **Next Steps**

1. Apply the pattern to remaining Priority 1 pages (ISPManagement, ProjectOperations, NetworkOperations)
2. Update remaining secondary pages
3. Test all tooltips and icons across the application
4. Validate responsive design on mobile devices
5. Gather feedback from users for any icon/tooltip improvements

---

## **Support Resources**

- Lucide React Icons: https://lucide.dev
- Shadcn/ui Tooltip: https://ui.shadcn.com/docs/components/tooltip
- Implementation pattern: See `src/pages/Stores.tsx` for complete example
