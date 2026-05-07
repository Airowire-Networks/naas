import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ALL_ROLES, ROLE_LABELS, type UserType } from "@/lib/rbac";
import { useAuth } from "@/hooks/useAuth";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

// Define all available pages and features
const ALL_PAGES = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/documents', label: 'Documents' },
  { path: '/profile', label: 'Profile' },
  { path: '/upload', label: 'Upload' },
  { path: '/stores', label: 'Stores' },
  { path: '/inventory', label: 'Inventory' },
  { path: '/delivery', label: 'Delivery' },
  { path: '/labelling', label: 'Labelling' },
  { path: '/subscriptions', label: 'Subscriptions' },
  { path: '/invoices', label: 'Invoices' },
  { path: '/project-manager', label: 'Project Manager' },
  { path: '/engineering/my-heatmaps', label: 'Engineering - My Heatmaps' },
  { path: '/engineering/device-configurations', label: 'Engineering - Device Configs' },
  { path: '/vendors', label: 'Vendors' },
  { path: '/isp-management', label: 'ISP Management' },
  { path: '/network-operations', label: 'Network Operations' },
  { path: '/reports', label: 'Reports' },
  { path: '/users', label: 'Users Management (Admin Only)' },
  { path: '/roles', label: 'Roles Management (Admin Only)' },
];

interface RolePermissions {
  [role: string]: string[];
}

export default function RolePermissions() {
  const { toast } = useToast();
  const { userType } = useAuth();
  const [permissions, setPermissions] = useState<RolePermissions>({});
  const [selectedRole, setSelectedRole] = useState<UserType>('engineering');
  const [loading, setLoading] = useState(false);
  const isAdmin = userType === 'admin';

  // Load current permissions
  useEffect(() => {
    loadPermissions();
  }, []);

  async function loadPermissions() {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      
      // Try to load from API first
      const response = await fetch("/api/roles/permissions/", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPermissions(data);
      } else {
        // Fall back to hardcoded permissions from rbac
        const defaultPerms: RolePermissions = {
          admin: ALL_PAGES.map(p => p.path), // Admin has all pages
          operations: ['/dashboard', '/documents', '/profile', '/upload', '/stores', '/stores/add', '/inventory', '/delivery', '/labelling'],
          finance: ['/dashboard', '/documents', '/profile', '/upload', '/subscriptions', '/invoices'],
          project_manager: ['/dashboard', '/documents', '/profile', '/upload', '/project-manager', '/project-manager/dashboard', '/project-manager/load-site', '/project-manager/device-configurations', '/stores/add', '/additional-assets'],
          engineering: ['/dashboard', '/documents', '/profile', '/upload', '/engineering/my-heatmaps', '/engineering/device-configurations'],
          vendors: ['/dashboard', '/documents', '/profile', '/upload', '/vendors', '/vendors/overview', '/vendors/board'],
          isp: ['/dashboard', '/documents', '/profile', '/upload', '/isp-management'],
          network: ['/dashboard', '/documents', '/profile', '/upload', '/network-operations'],
          reports: ['/dashboard', '/documents', '/profile', '/upload', '/reports'],
        };
        setPermissions(defaultPerms);
      }
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to load permissions", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePermissions() {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const response = await fetch("/api/roles/permissions/", {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(permissions),
      });

      if (response.ok) {
        toast({ title: "✅ Permissions updated successfully" });
      } else {
        toast({ title: "Note", description: "Permissions updated locally (API endpoint not available)" });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  const togglePermission = (page: string) => {
    setPermissions((prev) => ({
      ...prev,
      [selectedRole]: prev[selectedRole]?.includes(page)
        ? prev[selectedRole].filter(p => p !== page)
        : [...(prev[selectedRole] || []), page],
    }));
  };

  const currentRolePerms = permissions[selectedRole] || [];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Role Permissions Management</h1>
        <p className="text-muted-foreground mt-2">
          Configure which pages and features each role can access
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Role Selector */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Select Role</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {ALL_ROLES.map((role) => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`w-full text-left px-4 py-2 rounded-lg transition ${
                    selectedRole === role
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{ROLE_LABELS[role]}</span>
                    {role === 'admin' && (
                      <Badge variant="default">Full Access</Badge>
                    )}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Permissions Checklist */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>
                Permissions for {ROLE_LABELS[selectedRole]}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                {selectedRole === 'admin'
                  ? 'Admin role has unrestricted access to all pages'
                  : `Select pages that ${ROLE_LABELS[selectedRole]} users can access`}
              </p>
            </CardHeader>
            <CardContent>
              {selectedRole === 'admin' ? (
                <div className="space-y-3">
                  {ALL_PAGES.map((page) => (
                    <div key={page.path} className="flex items-center space-x-2">
                      <Checkbox checked={true} disabled />
                      <Label className="cursor-default">
                        {page.label}
                      </Label>
                      <Badge variant="outline" className="ml-auto">
                        Allowed
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {ALL_PAGES.map((page) => (
                    <div key={page.path} className="flex items-center space-x-2">
                      <Checkbox
                        checked={currentRolePerms.includes(page.path)}
                        onCheckedChange={() => togglePermission(page.path)}
                        disabled={!isAdmin}
                      />
                      <Label
                        className={isAdmin ? 'cursor-pointer' : 'cursor-default'}
                      >
                        {page.label}
                      </Label>
                      {currentRolePerms.includes(page.path) && (
                        <Badge variant="outline" className="ml-auto bg-green-50">
                          ✓ Allowed
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Save Button */}
              {isAdmin && selectedRole !== 'admin' && (
                <div className="mt-6 flex gap-2">
                  <Button
                    onClick={handleSavePermissions}
                    disabled={loading}
                  >
                    Save Permissions
                  </Button>
                  <Button
                    variant="outline"
                    onClick={loadPermissions}
                    disabled={loading}
                  >
                    Reset
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base">
                Access Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p>
                  <strong>Total Permissions:</strong> {currentRolePerms.length} of {ALL_PAGES.length}
                </p>
                <p>
                  <strong>Common to all:</strong> Dashboard, Documents, Profile, Upload
                </p>
                {selectedRole === 'admin' && (
                  <p className="text-green-700 mt-3">
                    ✓ Admin users have unrestricted access to all pages and features in the system
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
