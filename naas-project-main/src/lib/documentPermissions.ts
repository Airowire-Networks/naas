/**
 * Document Permission Utilities
 * 
 * Helper functions to check document operation permissions for users.
 * Use these functions to enforce permission-based UI and enforce operations.
 * 
 * Example:
 *   const canUpload = hasDocumentPermission(userType, 'upload', documentPermissions);
 *   if (!canUpload) return <PermissionDenied />;
 */

export type DocumentOperation = 'view' | 'upload' | 'edit' | 'delete' | 'download';

export interface DocumentPermissions {
  [role: string]: {
    [operation: string]: boolean;
  };
}

/**
 * Check if a user role can perform a specific document operation.
 * 
 * @param userType - The user's role (e.g., 'admin', 'engineering', 'finance')
 * @param operation - The operation to check (view, upload, edit, delete, download)
 * @param permissions - The permission matrix from API
 * @returns true if the operation is allowed, false otherwise
 * 
 * @example
 *   const canDelete = hasDocumentPermission('vendors', 'delete', permissions);
 *   if (canDelete) showDeleteButton();
 */
export function hasDocumentPermission(
  userType: string | undefined,
  operation: DocumentOperation,
  permissions: DocumentPermissions | undefined
): boolean {
  if (!userType || !permissions) return false;
 
  const rolePermissions = permissions[userType];
  if (!rolePermissions) return false;
  
  return rolePermissions[operation] ?? false;
}

/**
 * Get all allowed operations for a user role.
 * 
 * @param userType - The user's role
 * @param permissions - The permission matrix
 * @returns Array of allowed operations
 * 
 * @example
 *   const allowed = getAllowedOperations('operations', permissions);
 *   // Returns ['view', 'download']
 */
export function getAllowedOperations(
  userType: string | undefined,
  permissions: DocumentPermissions | undefined
): DocumentOperation[] {
  if (!userType || !permissions) return [];
  
  const rolePermissions = permissions[userType];
  if (!rolePermissions) return [];
  
  const operations: DocumentOperation[] = ['view', 'upload', 'edit', 'delete', 'download'];
  return operations.filter(op => rolePermissions[op]);
}

/**
 * Check if a user has any modification permissions (upload, edit, delete).
 * Useful for showing/hiding entire edit section.
 * 
 * @param userType - The user's role
 * @param permissions - The permission matrix
 * @returns true if user can modify documents
 * 
 * @example
 *   if (canModifyDocuments(userType, permissions)) {
 *     return <DocumentEditSection />;
 *   }
 */
export function canModifyDocuments(
  userType: string | undefined,
  permissions: DocumentPermissions | undefined
): boolean {
  return (
    hasDocumentPermission(userType, 'upload', permissions) ||
    hasDocumentPermission(userType, 'edit', permissions) ||
    hasDocumentPermission(userType, 'delete', permissions)
  );
}

/**
 * Get permission status for UI display.
 * 
 * @param userType - The user's role
 * @param permissions - The permission matrix
 * @returns Object with permission status for each operation
 * 
 * @example
 *   const status = getPermissionStatus(userType, permissions);
 *   // Returns {
 *   //   view: true,
 *   //   upload: false,
 *   //   edit: false,
 *   //   delete: false,
 *   //   download: false
 *   // }
 */
export function getPermissionStatus(
  userType: string | undefined,
  permissions: DocumentPermissions | undefined
): Record<DocumentOperation, boolean> {
  const operations: DocumentOperation[] = ['view', 'upload', 'edit', 'delete', 'download'];
  const status: Record<DocumentOperation, boolean> = {
    view: false,
    upload: false,
    edit: false,
    delete: false,
    download: false,
  };
  
  operations.forEach(op => {
    status[op] = hasDocumentPermission(userType, op, permissions);
  });
  
  return status;
}

/**
 * Get human-readable permission description for a role.
 * 
 * @param userType - The user's role
 * @param permissions - The permission matrix
 * @returns Readable description (e.g., "View only", "Full access", "View & Download")
 * 
 * @example
 *   const desc = getPermissionDescription('finance', permissions);
 *   // Returns "View only"
 */
export function getPermissionDescription(
  userType: string | undefined,
  permissions: DocumentPermissions | undefined
): string {
  const status = getPermissionStatus(userType, permissions);
  
  if (!status.view) return 'No access';
  
  if (status.upload && status.edit && status.delete && status.download) {
    return 'Full access';
  }
  
  const allowed: string[] = [];
  if (status.upload) allowed.push('Upload');
  if (status.edit) allowed.push('Edit');
  if (status.delete) allowed.push('Delete');
  if (status.download) allowed.push('Download');
  
  if (allowed.length === 0) return 'View only';
  return `View & ${allowed.join(', ')}`;
}

/**
 * Fallback default permissions for when API is unavailable.
 * Matches the backend defaults.
 */
export const DEFAULT_DOCUMENT_PERMISSIONS: DocumentPermissions = {
  admin: {
    view: true,
    upload: true,
    edit: true,
    delete: true,
    download: true,
  },
  engineering: {
    view: true,
    upload: true,
    edit: true,
    delete: true,
    download: true,
  },
  project_manager: {
    view: true,
    upload: true,
    edit: true,
    delete: true,
    download: true,
  },
  operations: {
    view: true,
    upload: false,
    edit: false,
    delete: false,
    download: false,
  },
  finance: {
    view: true,
    upload: false,
    edit: false,
    delete: false,
    download: false,
  },
  vendors: {
    view: true,
    upload: true,
    edit: true,
    delete: false,
    download: true,
  },
  isp: {
    view: true,
    upload: true,
    edit: true,
    delete: false,
    download: true,
  },
  network: {
    view: true,
    upload: true,
    edit: true,
    delete: false,
    download: true,
  },
  reports: {
    view: true,
    upload: false,
    edit: false,
    delete: false,
    download: false,
  },
};

/**
 * Usage Example in React Component:
 * 
 * import { hasDocumentPermission, getAllowedOperations, canModifyDocuments } from '@/lib/documentPermissions';
 * import { useAuth } from '@/hooks/useAuth';
 * 
 * export function DocumentsUI() {
 *   const { userType } = useAuth();
 *   const [permissions, setPermissions] = useState<DocumentPermissions>({});
 *   
 *   useEffect(() => {
 *     loadPermissions();
 *   }, []);
 *   
 *   async function loadPermissions() {
 *     const res = await fetch('/api/documents/permissions/', {
 *       headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
 *     });
 *     if (res.ok) setPermissions(await res.json());
 *   }
 *   
 *   return (
 *     <div>
 *       {hasDocumentPermission(userType, 'view', permissions) && (
 *         <DocumentList />
 *       )}
 *       
 *       {hasDocumentPermission(userType, 'upload', permissions) && (
 *         <UploadButton />
 *       )}
 *       
 *       {canModifyDocuments(userType, permissions) && (
 *         <InfoBox>You can modify documents for this role.</InfoBox>
 *       )}
 *     </div>
 *   );
 * }
 */
