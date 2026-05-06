# Engineering HeatMap Upload Guide

## Overview
The Engineering HeatMap page allows engineers to upload heatmap data using Excel/CSV files. This feature supplements the assignments created in Project HeatMap.

## How to Upload

### Single Upload
1. Click the **Upload** button in the "Assigned HeatMaps" card header
2. Select a single Excel (.xlsx, .xls) or CSV file
3. The file is parsed and entries are added to the table
4. Success notification shows number of heatmaps loaded

### Bulk Upload
1. Click the **Bulk Upload** button in the "Assigned HeatMaps" card header
2. Select an Excel or CSV file containing multiple heatmap records
3. All valid entries from the file are imported to the table
4. Success notification shows total count imported

## File Format

### Required Columns
Your Excel/CSV file must contain these columns (exact names or alternatives accepted):

| Column Name | Alternatives | Expected Format | Example |
|-------------|--------------|-----------------|---------|
| Store Name | storeName, store_name | Text | "Downtown Store A" |
| Floor Plan | floorPlan, floor_plan | File path or URL (optional) | "https://docs.../plan.pdf" |
| Deadline | deadline | Date format | "2025-01-15" or "01/15/2025" |
| AP Count | apCount, ap_count | Integer | 12 |
| Area | area | Text with units | "12,000 sqft" |
| Status | status | One of: Pending, In Progress, Done, Cancelled | "Pending" |

### Column Names
- Column names are **case-insensitive**
- System accepts alternative naming conventions (camelCase, snake_case, or Title Case)
- Unknown columns are ignored

### Data Validation
- **Store Name**: Required (empty entries are filtered out)
- **AP Count**: Numeric value, defaults to 0 if not provided or invalid
- **Deadline**: Any date format, system will parse and display consistently
- **Status**: Defaults to "Pending" if not specified or invalid
- **Floor Plan** & **Area**: Optional

## Example CSV Format

```csv
Store Name,Floor Plan,Deadline,AP Count,Area,Status
Downtown Store A,https://docs.../plan1.pdf,2025-01-15,12,12000 sqft,Pending
Uptown Store B,https://docs.../plan2.pdf,2025-01-20,8,8500 sqft,In Progress
Mall Location C,,2025-02-01,15,15000 sqft,Pending
Airport Hub,https://docs.../plan4.pdf,2025-01-10,20,20000 sqft,Done
```

## Example Excel Format

| Store Name | Floor Plan | Deadline | AP Count | Area | Status |
|---|---|---|---|---|---|
| Downtown Store A | https://docs.../plan1.pdf | 2025-01-15 | 12 | 12000 sqft | Pending |
| Uptown Store B | https://docs.../plan2.pdf | 2025-01-20 | 8 | 8500 sqft | In Progress |
| Mall Location C | | 2025-02-01 | 15 | 15000 sqft | Pending |

## Table Display

### After Upload
- **API Assignments**: Rows fetched from Project HeatMap (white background)
- **Uploaded Entries**: Your uploaded data (amber-tinted background marked as "Uploaded")
- Both types display in the same table

### Column Meanings
- **Store Name**: Primary identifier with store code shown below
- **Floor Plan**: Download link to associated floor plan document
- **Deadline**: Target completion date
- **AP Count**: Number of Access Points needed
- **Area**: Physical space dimensions
- **Status**: Current workflow stage (Pending → In Progress → Done)
- **Actions**: Context buttons to Start, Complete, or Delete entries

## Managing Uploads

### Edit Uploaded Data
- Uploaded entries are **read-only in the table**
- To modify, delete the row and re-upload with corrected data

### Delete Uploaded Entry
1. Find the row with amber background (marked "Uploaded")
2. Click the trash icon in the Actions column
3. Entry is removed from the table

### Persistence
- **Uploaded entries**: Stored in browser session memory (not persisted)
- **API Assignments**: Permanent (from Project HeatMap)
- Refresh page clears uploaded entries

## Notes

- **Engineering View Only**: This page is only available to users with Engineering feature enabled
- **Read-Only Assignments**: Assignments come from Project HeatMap; engineers cannot create assignments here
- **No Project HeatMap Content**: Project HeatMap data does not appear on this page
- **Supplementary Data**: Uploads provide quick data entry for tracking purposes

## Troubleshooting

| Issue | Solution |
|-------|----------|
| File not uploading | Check file format (.xlsx, .xls, or .csv only) |
| No data appears in table | Verify Store Name column is not empty; check column headers match expected names |
| Column values not recognized | Check column names (case-insensitive alternatives: storeName, store_name, etc.) |
| Dates displaying incorrectly | Ensure dates are in standard format (YYYY-MM-DD or MM/DD/YYYY) |
| Uploaded data disappeared | Page refresh clears session uploads; use Project HeatMap for permanent data |

## Related Pages

- **Project HeatMap**: Create and manage heatmap assignments (admin/PM only)
- **Store Management**: Manage store floor plans and details
- **Sales Management**: Sales performance tracking (separate feature)
