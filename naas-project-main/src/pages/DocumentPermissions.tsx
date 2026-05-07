import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Shield, Lock, Eye, Upload, Edit, Trash2, Download, LayoutGrid, List } from 'lucide-react';
import { ALL_ROLES, ROLE_LABELS, type UserType } from '@/lib/rbac';
import type { DocumentPermissions } from '@/lib/documentPermissions';
import { DEFAULT_DOCUMENT_PERMISSIONS } from '@/lib/documentPermissions';

const OPERATIONS = [
  { key: 'view',     label: 'View',     description: 'Read and browse documents',   icon: Eye },
  { key: 'upload',   label: 'Upload',   description: 'Add new files to folders',    icon: Upload },
  { key: 'edit',     label: 'Edit',     description: 'Rename or update documents',  icon: Edit },
  { key: 'delete',   label: 'Delete',   description: 'Remove files permanently',    icon: Trash2 },
  { key: 'download', label: 'Download', description: 'Export and download files',   icon: Download },
];

export default function DocumentPermissions() {
  const { toast } = useToast();
  const { userType } = useAuth();

  const [permissions, setPermissions] = useState<DocumentPermissions>(DEFAULT_DOCUMENT_PERMISSIONS);
  const [originalPermissions, setOriginalPermissions] = useState<DocumentPermissions>(DEFAULT_DOCUMENT_PERMISSIONS);
  const [selectedRole, setSelectedRole] = useState<UserType>('engineering');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'role' | 'matrix'>('role');

  const isAdmin = userType === 'admin';
  const currentPerms = permissions[selectedRole] ?? {};
  const hasChanges = JSON.stringify(permissions) !== JSON.stringify(originalPermissions);

  useEffect(() => { loadPermissions(); }, []);

  async function loadPermissions() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/documents/permissions/', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPermissions(data);
        setOriginalPermissions(JSON.parse(JSON.stringify(data)));
      } else {
        setPermissions(DEFAULT_DOCUMENT_PERMISSIONS);
        setOriginalPermissions(JSON.parse(JSON.stringify(DEFAULT_DOCUMENT_PERMISSIONS)));
      }
    } catch {
      setPermissions(DEFAULT_DOCUMENT_PERMISSIONS);
      setOriginalPermissions(JSON.parse(JSON.stringify(DEFAULT_DOCUMENT_PERMISSIONS)));
    } finally {
      setLoading(false);
    }
  }

  function toggle(role: string, operation: string) {
    if (!isAdmin) return;
    setPermissions((prev) => ({
      ...prev,
      [role]: { ...prev[role], [operation]: !prev[role]?.[operation] },
    }));
  }

  async function save() {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/documents/permissions/', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(permissions),
      });
      if (res.ok) {
        const result = await res.json();
        toast({ title: '✅ Permissions saved', description: result.message });
        setOriginalPermissions(JSON.parse(JSON.stringify(permissions)));
      } else {
        toast({ title: 'Error', description: 'Failed to save permissions', variant: 'destructive' });
      }
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setPermissions(JSON.parse(JSON.stringify(originalPermissions)));
  }

  function allowedCount(role: string) {
    return OPERATIONS.filter((op) => permissions[role]?.[op.key]).length;
  }

  if (loading && Object.keys(permissions).length === 0) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading permissions…</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Document Permissions
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure document operation permissions per role — View, Upload, Edit, Delete, and Download.
          </p>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 rounded-lg border p-1 bg-white">
          <button
            onClick={() => setView('role')}
            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-sm transition-colors ${
              view === 'role' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            }`}
          >
            <List className="h-4 w-4" />
            By Role
          </button>
          <button
            onClick={() => setView('matrix')}
            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-sm transition-colors ${
              view === 'matrix' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            Matrix
          </button>
        </div>
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          <Lock className="h-4 w-4 shrink-0" />
          <span>Only administrators can modify document permissions. Viewing current settings in read-only mode.</span>
        </div>
      )}

      {/* ── BY-ROLE VIEW ──────────────────────────────────────────────────── */}
      {view === 'role' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Role selector column */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Select Role</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 p-3">
                {ALL_ROLES.map((role) => {
                  const count = allowedCount(role);
                  const changed = JSON.stringify(permissions[role]) !== JSON.stringify(originalPermissions[role]);
                  return (
                    <button
                      key={role}
                      onClick={() => setSelectedRole(role)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        selectedRole === role
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'hover:bg-muted'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{ROLE_LABELS[role]}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {changed && (
                            <span className="h-2 w-2 rounded-full bg-yellow-400" title="Unsaved changes" />
                          )}
                          <Badge
                            variant={role === 'admin' ? 'default' : 'outline'}
                            className="text-xs"
                          >
                            {count}/{OPERATIONS.length}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Operations panel */}
          <div className="lg:col-span-3 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle>{ROLE_LABELS[selectedRole]} — Document Permissions</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedRole === 'admin'
                        ? 'Admin role has full access to all document operations.'
                        : `Configure what ${ROLE_LABELS[selectedRole]} users can do with documents.`}
                    </p>
                  </div>
                  <Badge
                    variant={allowedCount(selectedRole) === OPERATIONS.length ? 'default' : 'outline'}
                    className="shrink-0"
                  >
                    {allowedCount(selectedRole)}/{OPERATIONS.length} allowed
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {OPERATIONS.map((op) => {
                  const Icon = op.icon;
                  const enabled = currentPerms[op.key] ?? false;
                  const changed = enabled !== (originalPermissions[selectedRole]?.[op.key] ?? false);

                  return (
                    <div
                      key={op.key}
                      className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${
                        enabled ? 'bg-green-50 border-green-200' : 'bg-white'
                      }`}
                    >
                      <Checkbox
                        id={`${selectedRole}-${op.key}`}
                        checked={enabled}
                        onCheckedChange={() => toggle(selectedRole, op.key)}
                        disabled={!isAdmin}
                        className="h-5 w-5"
                      />
                      <Icon className={`h-4 w-4 shrink-0 ${enabled ? 'text-green-600' : 'text-muted-foreground'}`} />
                      <Label
                        htmlFor={`${selectedRole}-${op.key}`}
                        className={`flex-1 ${isAdmin ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        <span className="font-medium">{op.label}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{op.description}</span>
                      </Label>
                      <div className="flex items-center gap-2 shrink-0">
                        {changed && (
                          <span className="text-xs text-yellow-600 font-medium">Modified</span>
                        )}
                        {enabled ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            ✓ Allowed
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            Denied
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Access summary */}
            <Card className="bg-muted/30">
              <CardContent className="py-4">
                <div className="flex flex-wrap gap-4 text-sm">
                  <span><strong>Allowed:</strong> {allowedCount(selectedRole)} operations</span>
                  <span><strong>Denied:</strong> {OPERATIONS.length - allowedCount(selectedRole)} operations</span>
                  <span><strong>Role:</strong> {ROLE_LABELS[selectedRole]}</span>
                </div>
              </CardContent>
            </Card>

            {isAdmin && (
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={reset} disabled={!hasChanges || loading}>
                  Reset Changes
                </Button>
                <Button onClick={save} disabled={!hasChanges || loading}>
                  {loading ? 'Saving…' : 'Save Permissions'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MATRIX VIEW ───────────────────────────────────────────────────── */}
      {view === 'matrix' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-muted/60 border-b">
                      <th className="w-44 px-4 py-3 text-left font-semibold text-muted-foreground uppercase tracking-wide text-xs">
                        Role
                      </th>
                      {OPERATIONS.map((op) => {
                        const Icon = op.icon;
                        return (
                          <th key={op.key} className="px-4 py-3 text-center font-semibold text-muted-foreground uppercase tracking-wide text-xs">
                            <div className="flex flex-col items-center gap-1">
                              <Icon className="h-4 w-4" />
                              <span>{op.label}</span>
                            </div>
                          </th>
                        );
                      })}
                      <th className="px-4 py-3 text-center font-semibold text-muted-foreground uppercase tracking-wide text-xs">
                        Access
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ALL_ROLES.map((role, i) => {
                      const count = allowedCount(role);
                      const isFullAccess = count === OPERATIONS.length;
                      const isNoAccess = count === 0;

                      return (
                        <tr
                          key={role}
                          className={`border-b transition-colors hover:bg-muted/30 cursor-pointer ${
                            selectedRole === role ? 'bg-primary/5' : i % 2 === 0 ? 'bg-white' : 'bg-muted/10'
                          }`}
                          onClick={() => { setSelectedRole(role); setView('role'); }}
                        >
                          <td className="px-4 py-3 font-medium">
                            <div className="flex items-center gap-2">
                              {ROLE_LABELS[role]}
                              {role === 'admin' && (
                                <Badge variant="default" className="text-xs">Admin</Badge>
                              )}
                            </div>
                          </td>
                          {OPERATIONS.map((op) => {
                            const enabled = permissions[role]?.[op.key] ?? false;
                            const changed = enabled !== (originalPermissions[role]?.[op.key] ?? false);
                            return (
                              <td key={op.key} className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center">
                                  <Checkbox
                                    checked={enabled}
                                    onCheckedChange={() => toggle(role, op.key)}
                                    onClick={(e) => e.stopPropagation()}
                                    disabled={!isAdmin}
                                    className={`h-5 w-5 ${changed ? 'ring-2 ring-yellow-400' : ''}`}
                                  />
                                </div>
                              </td>
                            );
                          })}
                          <td className="px-4 py-3 text-center">
                            <Badge
                              variant={isFullAccess ? 'default' : isNoAccess ? 'destructive' : 'secondary'}
                              className="text-xs"
                            >
                              {isFullAccess ? 'Full' : isNoAccess ? 'None' : `${count}/${OPERATIONS.length}`}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">Click any row to edit that role's permissions in detail view.</p>

          {isAdmin && (
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={reset} disabled={!hasChanges || loading}>
                Reset Changes
              </Button>
              <Button onClick={save} disabled={!hasChanges || loading}>
                {loading ? 'Saving…' : 'Save Permissions'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── OPERATIONS REFERENCE ──────────────────────────────────────────── */}
      <Card className="bg-muted/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Operations Reference
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {OPERATIONS.map((op) => {
              const Icon = op.icon;
              return (
                <div key={op.key} className="flex items-start gap-2">
                  <Icon className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{op.label}</p>
                    <p className="text-xs text-muted-foreground">{op.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

