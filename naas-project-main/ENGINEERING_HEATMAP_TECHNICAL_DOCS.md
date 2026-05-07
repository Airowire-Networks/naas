# Engineering HeatMap Implementation - Technical Documentation

## Overview
The Engineering HeatMap page (`src/pages/MyHeatmaps.tsx`) has been enhanced to provide comprehensive heatmap tracking with upload capabilities. This is a read-only view for assignment creation (assignments originate from Project HeatMap), but engineers can upload supplementary heatmap data.

## Architecture

### Component Structure

**File**: `src/pages/MyHeatmaps.tsx`

**Type**: React Functional Component
**Feature Flag**: Engineering (checked on mount)
**Route Access**: `/engineering/heatmap` (via routing configuration)

### Data Flow

```
┌─────────────────────┐
│ Engineering HeatMap │
│    (My Heatmaps)    │
├─────────────────────┤
│   API Assignments   │  ← Fetched from /api/my-assignments/
│   (from Project     │
│    HeatMap)         │
│                     │
│   Uploaded Data     │  ← Parsed from CSV/Excel files
│   (Session State)   │
└─────────────────────┘
```

### Data Types

```typescript
interface AssignmentRow {
  id: string;
  city: string;
  store_id: string;
  store_code: string;
  deadline_at: string;
  status: 'Pending' | 'In Progress' | 'Done' | 'Cancelled';
  assigned_by: string | null;
  aps_needed: number | null;
  remarks: string | null;
  completed_at: string | null;
  floors?: number | null;
  floor_size?: string | null;
  heatmap_files?: string[] | null;
  stores?: {
    floor_plan_files?: Array<{name: string; path: string; url: string}>;
    has_floor_plan?: boolean;
  };
}

interface UploadedHeatmap {
  id: string;
  storeName: string;
  floorPlanFile?: string;
  deadline: string;
  apCount: number;
  area: string;
  status: string;
  source: 'upload'; // Marks as user-uploaded
}
```

## State Management

### Component State Variables

| Variable | Type | Purpose |
|----------|------|---------|
| `rows` | `AssignmentRow[]` | API assignments from Project HeatMap |
| `uploadedHeatmaps` | `UploadedHeatmap[]` | User-uploaded heatmap entries (session) |
| `completionOpen` | `boolean` | Completion dialog visibility |
| `activeAssignment` | `AssignmentRow \| null` | Currently selected assignment |
| `apsNeeded` | `string` | APs needed field (completion form) |
| `remarks` | `string` | Remarks field (completion form) |
| `floors` | `string` | Number of floors field (completion) |
| `floorSize` | `string` | Floor size field (completion) |
| `saving` | `boolean` | Completion submission in progress |
| `loading` | `boolean` | Initial data load in progress |
| `storeNames` | `Record<string, string>` | Store ID → Name mapping |
| `assignerNames` | `Record<string, string>` | User ID → Name mapping |
| `completeFiles` | `File[]` | Files to upload on completion |

## API Integration

### Endpoints Used

1. **Fetch Assignments**
   - Endpoint: `/api/my-assignments/`
   - Method: GET
   - Headers: `Authorization: Bearer {token}`
   - Returns: `AssignmentRow[]`

2. **Fetch Stores**
   - Endpoint: `/api/stores/`
   - Method: GET
   - Headers: `Authorization: Bearer {token}`
   - Returns: Array of store objects with `id` and `store` name

3. **Fetch Users**
   - Endpoint: `/api/users/`
   - Method: GET
   - Headers: `Authorization: Bearer {token}`
   - Returns: Array of user profiles with `id`, `full_name`, `email`

4. **Update Assignment Status**
   - Endpoint: `/api/site-assignments/{id}/`
   - Method: PATCH
   - Headers: `Authorization: Bearer {token}`, `Content-Type: application/json`
   - Body: `{ status: string }`

5. **Complete Assignment**
   - Endpoint: `/api/site-assignments/{id}/`
   - Method: PATCH
   - Headers: `Authorization: Bearer {token}`, `Content-Type: application/json`
   - Body: Completion details (status, aps_needed, floors, floor_size, heatmap_files, etc.)

6. **Upload Heatmap Files**
   - Endpoint: `/api/upload-heatmap/`
   - Method: POST
   - Headers: `Authorization: Bearer {token}`
   - FormData: `file`, `assignment_id`
   - Returns: `{ url: string }`

## Upload Processing

### Single Upload Handler

```typescript
function handleSingleUpload(e: React.ChangeEvent<HTMLInputElement>)
```

**Flow**:
1. Get file from input element
2. Read file as ArrayBuffer
3. Parse with XLSX library
4. Map JSON data to UploadedHeatmap objects
5. Filter out empty store names
6. Add to state
7. Show success/error toast

**File Input**: Hidden, triggered by "Upload" button click

### Bulk Upload Handler

```typescript
function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>)
```

**Flow**:
1. Same as single upload
2. Processes all rows from first worksheet
3. Accumulates all valid entries

**File Input**: Hidden, triggered by "Bulk Upload" button click

### File Parsing Logic

Uses XLSX library to:
- Read file as binary array
- Parse first worksheet
- Convert rows to JSON objects
- Map to standardized UploadedHeatmap format
- Accept flexible column naming:
  - `Store Name` → `storeName` → `store_name`
  - `Floor Plan` → `floorPlan` → `floor_plan`
  - `AP Count` → `apCount` → `ap_count`
  - Similar for other fields

### Data Validation

- **Store Name**: Required (must not be empty)
- **AP Count**: Parsed as integer, defaults to 0
- **Status**: Defaults to "Pending" if invalid
- **Deadline**: Parsed as date string
- **Area**: Stored as-is

## UI Components

### Upload Buttons

Located in CardHeader:
- **Upload Button**: Triggers single file upload
- **Bulk Upload Button**: Triggers bulk file upload
- Both accept: `.xlsx`, `.xls`, `.csv`

### Data Table

Native HTML `<table>` (TailwindCSS styled, not shadcn `<Table>`)

**Columns**:
1. **Store Name**: Primary key with code below
2. **Floor Plan**: Download link or "—"
3. **Deadline**: Formatted date
4. **AP Count**: Blue circular badge
5. **Area**: Text field
6. **Status**: Color-coded badge
7. **Actions**: Context buttons

**Row Types**:
- **API Assignments**: White background, includes Start/Complete/Done/Cancelled actions
- **Uploaded Data**: Amber background (~50% opacity), includes Delete action

### Completion Dialog

Modal form for marking assignments as Done:
- Heatmap file upload (multiple)
- Number of floors (required)
- Floor size (required)
- APs needed (required)
- Remarks (optional)
- Cancel/Done buttons

## Date Formatting

```typescript
function formatDate(dateStr: string): string
```

Converts date strings to user-readable format:
- Input: `"2025-01-15"` or `"2025-01-15T00:00:00"`
- Output: `"Jan 15, 2025"`
- Fallback: Original string if parse fails

## Status Styling

```typescript
const statusColor = status === 'Pending' ? 'bg-yellow-100 text-yellow-800'
  : status === 'In Progress' ? 'bg-blue-100 text-blue-800'
  : status === 'Done' ? 'bg-green-100 text-green-800'
  : 'bg-gray-100 text-gray-800';
```

## Import Statements

```typescript
import { useEffect, useState, useRef } from 'react';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Map, CheckCircle, Loader2, Upload, FileUp, Trash2, Eye, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import * as XLSX from 'xlsx';
```

## Error Handling

- **File parsing errors**: Toast notification with error message
- **API failures**: Toast notification with backend error
- **Empty uploads**: Toast notification indicating no valid data
- **Validation errors**: Toast notification before submission
- **Upload failures**: Toast notification with specific error

## Security Considerations

- Feature flag validation (Engineering role required)
- Token-based authentication for all API calls
- File type restrictions (.xlsx, .xls, .csv only)
- Input validation (store names required, numeric conversion)

## Known Limitations

1. **Session Storage**: Uploaded entries cleared on page refresh
2. **Read-Only Assignments**: Cannot create assignments in this view
3. **Project HeatMap Dependency**: Assignments only come from Project HeatMap
4. **File Size**: Limited by browser FileReader API (typically ~500MB)
5. **TypeScript Warnings**: Pre-existing `td` type warnings don't block build

## Performance Considerations

- Large file uploads parsed synchronously (potential UI freeze for very large files)
- Store name and user mappings cached in component state
- No pagination (assumes reasonable number of assignments < 1000)

## Future Enhancements

- Sort/filter table by column
- Export uploaded data to Excel
- Persist uploaded data to backend
- Bulk edit for status changes
- Search across store names
- Date range filtering
- CSV export of current table

## Testing Checklist

- [ ] Upload single CSV file with valid data
- [ ] Upload single Excel file with headers
- [ ] Try bulk upload with multiple rows
- [ ] Test column name flexibility (Store Name vs storeName vs store_name)
- [ ] Verify uploaded rows appear in amber background
- [ ] Delete uploaded entry and verify removal
- [ ] Refresh page and verify uploaded data cleared
- [ ] Test completion workflow (Start → Complete)
- [ ] Verify store names resolve from API
- [ ] Test with empty Store Name column (should filter)
- [ ] Test invalid date formats (should display as-is)
- [ ] Verify feature flag blocks non-engineering users
