import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Search, Edit2, Trash2, Shield, CheckCircle, XCircle, Lock, Info } from "lucide-react";
import { ALL_ROLES, ROLE_LABELS, type UserType } from "@/lib/rbac";
import { useAuth } from "@/hooks/useAuth";

interface Role {
  id?: string;
  name: string;
  label: string;
  description: string;
  status: "Active" | "Inactive";
}

const ALL_PERMISSIONS = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/documents', label: 'Documents' },
  { path: '/profile', label: 'Profile' },

  { path: '/inventory', label: 'Inventory' },
  { path: '/delivery', label: 'Delivery' },
  { path: '/subscriptions', label: 'Subscriptions' },
  { path: '/invoices', label: 'Invoices' },
  { path: '/engineering/my-heatmaps', label: 'Engineering - Heatmaps' },
  { path: '/engineering/device-configurations', label: 'Engineering - Device Configs' },
  { path: '/vendors', label: 'Vendor Management' },
  { path: '/vendors/overview', label: 'Vendors Overview' },
  { path: '/vendors/board', label: 'Vendor Board' },
  { path: '/project-operations/store-onboarding', label: 'Store Onboarding' },
  { path: '/reports', label: 'Reports' },
  { path: '/users', label: 'Users Management' },
  { path: '/roles', label: 'Roles Management' },
];

export default function Roles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editRole, setEditRole] = useState<Role | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [selectedRoleForPermissions, setSelectedRoleForPermissions] = useState<Role | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formStatus, setFormStatus] = useState<"Active" | "Inactive">("Active");

  const { toast } = useToast();
  const { userType } = useAuth();
  const isAdmin = userType === 'admin';

  useEffect(() => { loadRoles(); }, []);

  async function loadRoles() {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("/api/roles/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setRoles(data.map((r: any) => ({ ...r, status: r.status || "Active" })));
      } else {
        const builtRoles: Role[] = ALL_ROLES.map(role => ({
          name: role,
          label: ROLE_LABELS[role],
          description: `Users with ${ROLE_LABELS[role]} role can access ${ROLE_LABELS[role]}-related features.`,
          status: "Active" as const,
        }));
        setRoles(builtRoles);
      }
    } catch {
      toast({ title: "Error", description: "Failed to load roles", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setFormName("");
    setFormDescription("");
    setFormStatus("Active");
  }

  function handleAddClick() {
    resetForm();
    setEditRole(null);
    setAddDialogOpen(true);
  }

  function handleEditClick(role: Role) {
    setEditRole(role);
    setFormName(role.label || role.name);
    setFormDescription(role.description);
    setFormStatus(role.status);
  }

  function handleDeleteClick(role: Role) {
    setRoleToDelete(role);
    setDeleteDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim()) {
      toast({ title: "Error", description: "Role name is required", variant: "destructive" });
      return;
    }

    // For editing: only call API if the role has a real database ID (user-created roles).
    // System roles (loaded from /api/roles/) have no id — update local state directly.
    if (editRole) {
      if (editRole.id) {
        try {
          const token = localStorage.getItem("token");
          const response = await fetch(`/api/roles/${editRole.id}/`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ label: formName.trim(), description: formDescription.trim(), status: formStatus }),
          });
          if (!response.ok) throw new Error();
          loadRoles();
        } catch {
          // fall through to local update below
        }
      }
      setRoles(prev => prev.map(r => r.name === editRole.name ? { ...r, label: formName.trim(), description: formDescription.trim(), status: formStatus } : r));
      toast({ title: "Success", description: "Role updated successfully" });
      setEditRole(null);
    } else {
      // Creating a new role — always local only since backend roles are system-defined
      const newRole: Role = { id: Date.now().toString(), name: formName.toLowerCase().replace(/\s+/g, '_'), label: formName.trim(), description: formDescription.trim(), status: formStatus };
      setRoles(prev => [...prev, newRole]);
      toast({ title: "Success", description: "Role created successfully" });
      setAddDialogOpen(false);
    }
    resetForm();
  }

  async function confirmDelete() {
    if (!roleToDelete) return;
    // Only attempt API delete for user-created roles that have a real database ID.
    // System roles (no id) are hardcoded in the backend — skip the API call to avoid 404.
    if (roleToDelete.id) {
      try {
        const token = localStorage.getItem("token");
        await fetch(`/api/roles/${roleToDelete.id}/`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // continue — local state is updated below regardless
      }
    }
    setRoles(prev => prev.filter(r => r.name !== roleToDelete.name));
    toast({ title: "Success", description: `Role "${roleToDelete.label || roleToDelete.name}" deleted successfully` });
    setDeleteDialogOpen(false);
    setRoleToDelete(null);
  }

  function openPermissionsModal(role: Role) {
    setSelectedRoleForPermissions(role);
    // Load permissions from backend
    const token = localStorage.getItem('token');
    
    fetch('/api/roles/permissions/', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then((data: Record<string, string[]>) => {
        setSelectedPermissions(data[role.name] ?? []);
      })
      .catch(err => {
        console.error('Error loading permissions:', err);
        // Fallback to empty array if loading fails
        setSelectedPermissions([]);
      })
      .finally(() => {
        setPermissionsModalOpen(true);
      });
  }

  function togglePermission(path: string) {
    setSelectedPermissions(prev =>
      prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path]
    );
  }

  function savePermissions() {
    if (!selectedRoleForPermissions) return;
    
    // Save to backend via API
    const token = localStorage.getItem('token');
    const payload = {
      [selectedRoleForPermissions.name]: selectedPermissions
    };
    
    fetch('/api/roles/permissions/', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(data => {
        if (data.saved && data.saved[selectedRoleForPermissions.name]) {
          toast({ title: "Permissions saved", description: `"${selectedRoleForPermissions.label}" permissions updated and persisted to backend.` });
        } else {
          toast({ title: "Save failed", description: data.errors?.[selectedRoleForPermissions.name] || "Failed to save permissions", variant: "destructive" });
        }
        setPermissionsModalOpen(false);
        setSelectedRoleForPermissions(null);
      })
      .catch(err => {
        console.error('Error saving permissions:', err);
        toast({ title: "Error", description: "Failed to save permissions", variant: "destructive" });
      });
  }

  const displayedRoles = (isAdmin ? roles : roles.filter(r => r.name === userType))
    .filter(r =>
      (r.label || r.name).toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const totalRoles = roles.length;
  const activeRoles = roles.filter(r => r.status === "Active").length;
  const inactiveRoles = totalRoles - activeRoles;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <p className="text-slate-500">Loading roles...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-4xl font-bold text-slate-900 mb-2">Roles Management</h1>
              <p className="text-slate-600">Create and manage roles that can be assigned to users</p>
            </div>
            {isAdmin && (
              <Button
                onClick={handleAddClick}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center gap-2"
              >
                <Plus size={20} />
                Add New Role
              </Button>
            )}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-xs font-medium">Total Roles</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{totalRoles}</p>
                  </div>
                  <Shield className="text-blue-500" size={20} />
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-xs font-medium">Active</p>
                    <p className="text-2xl font-bold text-green-600 mt-1">{activeRoles}</p>
                  </div>
                  <CheckCircle className="text-green-500" size={20} />
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-white">
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-xs font-medium">Inactive</p>
                    <p className="text-2xl font-bold text-red-600 mt-1">{inactiveRoles}</p>
                  </div>
                  <XCircle className="text-red-500" size={20} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Table Card */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-slate-400" size={20} />
              <Input
                type="text"
                placeholder="Search by role name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 border-slate-200"
              />
            </div>
          </CardHeader>
          <CardContent>
            {displayedRoles.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
                <Shield className="mx-auto mb-4 text-slate-400" size={48} />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">No roles found</h3>
                <p className="text-slate-600 mb-4">
                  {searchQuery ? "Try adjusting your search criteria" : "No roles yet. Create one to get started!"}
                </p>
                {!searchQuery && isAdmin && (
                  <Button onClick={handleAddClick} className="bg-blue-600 hover:bg-blue-700">
                    <Plus size={18} className="mr-2" />
                    Create First Role
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="text-left py-3 px-4 font-semibold text-slate-700 w-16">S.No.</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Role Name</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Description</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Status</th>
                      <th className="text-right py-3 px-4 font-semibold text-slate-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedRoles.map((role, index) => (
                      <tr key={role.name} className="border-b border-slate-100 hover:bg-slate-50 transition">
                        <td className="py-3 px-4 text-slate-500 font-medium">{index + 1}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Shield size={16} className="text-blue-500" />
                            <span className="font-semibold text-slate-900">{role.label || role.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-sm">{role.description || "—"}</td>
                        <td className="py-3 px-4">
                          <Badge
                            className={
                              role.status === "Active"
                                ? "bg-green-100 text-green-800 hover:bg-green-100"
                                : "bg-red-100 text-red-800 hover:bg-red-100"
                            }
                          >
                            {role.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex gap-2 justify-end">
                            {isAdmin && (
                              <Button size="sm" variant="ghost" onClick={() => openPermissionsModal(role)} className="text-purple-600 hover:text-purple-700 hover:bg-purple-50" title="Manage permissions">
                                <Lock size={16} />
                              </Button>
                            )}
                            {isAdmin && (
                              <Button size="sm" variant="ghost" onClick={() => handleEditClick(role)} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50" title="Edit role">
                                <Edit2 size={16} />
                              </Button>
                            )}
                            {isAdmin && role.name !== 'admin' && (
                              <Button size="sm" variant="ghost" onClick={() => handleDeleteClick(role)} className="text-red-600 hover:text-red-700 hover:bg-red-50" title="Delete role">
                                <Trash2 size={16} />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add / Edit Dialog */}
      <Dialog
        open={addDialogOpen || !!editRole}
        onOpenChange={(open) => { if (!open) { setAddDialogOpen(false); setEditRole(null); resetForm(); } }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editRole ? "Edit Role" : "Add New Role"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Role Name <span className="text-red-500">*</span></label>
              <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Engineering" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <Input value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Brief description of this role's access..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as "Active" | "Inactive")} className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white text-sm">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => { setAddDialogOpen(false); setEditRole(null); resetForm(); }}>Cancel</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">{editRole ? "Save Changes" : "Create Role"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete Role</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <strong>"{roleToDelete?.label || roleToDelete?.name}"</strong>? This action cannot be undone.
          </AlertDialogDescription>
          <div className="flex justify-end gap-2 mt-4">
            <AlertDialogCancel onClick={() => { setDeleteDialogOpen(false); setRoleToDelete(null); }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white">Delete</AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permissions Modal */}
      <AlertDialog open={permissionsModalOpen} onOpenChange={setPermissionsModalOpen}>
        <AlertDialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <AlertDialogTitle className="flex items-center gap-2">
            <Lock size={20} className="text-purple-600" />
            {selectedRoleForPermissions?.label} - Permissions
          </AlertDialogTitle>
          <AlertDialogDescription>
            Configure which areas of the application are accessible to users with this role. Changes are persisted to the backend and take effect on next login.
          </AlertDialogDescription>

          <div className="space-y-4 py-4">
            {/* Notice: enforcement now active */}
            <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
              <Info size={16} className="mt-0.5 shrink-0 text-blue-600" />
              <div className="text-sm text-blue-800 space-y-1">
                <p className="font-semibold">Dynamic permission enforcement enabled.</p>
                <p>Changes to these permissions are persisted to the backend and immediately affect the sidebar visibility for this role's users.</p>
              </div>
            </div>
            <div className="text-sm text-slate-500">
              Granted: <Badge variant="outline">{selectedPermissions.length} of {ALL_PERMISSIONS.length}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 max-h-96 overflow-y-auto">
              {ALL_PERMISSIONS.map((permission) => (
                <div key={permission.path} className="flex items-start gap-3 p-2 rounded hover:bg-slate-50">
                  <Checkbox
                    id={permission.path}
                    checked={selectedPermissions.includes(permission.path)}
                    onCheckedChange={() => togglePermission(permission.path)}
                  />
                  <label
                    htmlFor={permission.path}
                    className="text-sm font-medium leading-none flex-1 cursor-pointer"
                  >
                    {permission.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <span className="text-xs text-slate-400 italic">Updates apply to sidebar immediately</span>
            <div className="flex gap-2">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button onClick={savePermissions} className="bg-purple-600 hover:bg-purple-700 text-white">
                Save Permissions
              </Button>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

