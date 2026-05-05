-- Cleanup script: Fix duplicate "Internal" folders
-- This renames old "Internal" folders to use store names
-- Safe to run - only affects folders still named "Internal"

-- Rename old "Internal" folders to store names
UPDATE api_documentfolder df
SET df.folder_name = (
    SELECT s.store 
    FROM api_store s 
    WHERE s.store_code = df.store_code
),
df.folder_path = CONCAT('stores/', df.store_code, '/', (
    SELECT s.store 
    FROM api_store s 
    WHERE s.store_code = df.store_code
))
WHERE df.folder_name = 'Internal'
  AND df.folder_type = 'internal'
  AND df.parent_folder_id IS NULL;

-- Verify the changes
SELECT 'Updated records:' as status;
SELECT store_code, folder_name, folder_type, folder_path 
FROM api_documentfolder 
WHERE folder_type = 'internal' 
  AND parent_folder_id IS NULL
ORDER BY store_code;

-- Show any remaining "Internal" folders (should be empty)
SELECT 'Remaining Internal folders (should be empty):' as status;
SELECT store_code, folder_name, folder_type 
FROM api_documentfolder 
WHERE folder_name = 'Internal' 
  AND folder_type = 'internal' 
  AND parent_folder_id IS NULL;
