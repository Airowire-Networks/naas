import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle } from "lucide-react";
import { menuByType, ROLE_LABELS } from "@/lib/rbac";

export default function RoleComparison() {
  const adminMenus = menuByType['admin'];
  const engineeringMenus = menuByType['engineering'];

  const allMenuItems = new Set<string>();
  adminMenus.forEach(menu => allMenuItems.add(menu.title));
  engineeringMenus.forEach(menu => allMenuItems.add(menu.title));

  const hasAccess = (role: 'admin' | 'engineering', menuTitle: string) => {
    return menuByType[role].some(m => m.title === menuTitle);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Role-Based Access Comparison</h1>
          <p className="text-slate-600">Admin vs Engineering user access levels</p>
        </div>

        {/* Comparison Table */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-slate-100 border-b">
            <CardTitle>Menu & Feature Access by Role</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-slate-200">
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Menu / Feature</th>
                    <th className="text-center py-4 px-6 font-semibold">
                      <div className="flex items-center justify-center gap-2">
                        <Badge className="bg-blue-600">Admin</Badge>
                      </div>
                    </th>
                    <th className="text-center py-4 px-6 font-semibold">
                      <div className="flex items-center justify-center gap-2">
                        <Badge className="bg-purple-600">Engineering</Badge>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from(allMenuItems).map((menuItem) => (
                    <tr key={menuItem} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="py-4 px-6 font-medium text-slate-900">{menuItem}</td>
                      <td className="py-4 px-6 text-center">
                        {hasAccess('admin', menuItem) ? (
                          <div className="flex items-center justify-center">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="ml-2 text-xs text-green-600 font-semibold">✓ Access</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center">
                            <XCircle className="h-5 w-5 text-red-400" />
                            <span className="ml-2 text-xs text-red-400 font-semibold">✗ Blocked</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6 text-center">
                        {hasAccess('engineering', menuItem) ? (
                          <div className="flex items-center justify-center">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="ml-2 text-xs text-green-600 font-semibold">✓ Access</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center">
                            <XCircle className="h-5 w-5 text-red-400" />
                            <span className="ml-2 text-xs text-red-400 font-semibold">✗ Blocked</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          {/* Admin Summary */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-blue-50 border-b border-blue-200">
              <CardTitle className="text-blue-900">Admin User</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-2">Email:</p>
                <p className="text-lg text-slate-900">bharati.s@airowire.com</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-2">Role:</p>
                <Badge className="bg-blue-600 text-white">Admin</Badge>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-2">Accessible Pages:</p>
                <ul className="space-y-1 text-sm text-slate-700">
                  <li>✅ Dashboard</li>
                  <li>✅ All Operations menus</li>
                  <li>✅ All Finance menus</li>
                  <li>✅ Users Management</li>
                  <li>✅ Roles Management</li>
                  <li>✅ Settings</li>
                  <li>✅ All 12 sidebar sections</li>
                </ul>
              </div>
              <div className="pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  <strong>Access Level:</strong> <span className="text-green-600 font-semibold">FULL SYSTEM ACCESS</span>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Engineering Summary */}
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-purple-50 border-b border-purple-200">
              <CardTitle className="text-purple-900">Engineering User</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-2">Email (Example):</p>
                <p className="text-lg text-slate-900">eng@example.com</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-2">Role:</p>
                <Badge className="bg-purple-600 text-white">Engineering</Badge>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-2">Accessible Pages:</p>
                <ul className="space-y-1 text-sm text-slate-700">
                  <li>✅ Dashboard</li>
                  <li>✅ Engineering → My Heatmaps</li>
                  <li>✅ Engineering → Device Configurations</li>
                  <li>✅ Documents</li>
                  <li>❌ Users Management (BLOCKED)</li>
                  <li>❌ Roles Management (BLOCKED)</li>
                  <li>❌ Other modules (BLOCKED)</li>
                </ul>
              </div>
              <div className="pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  <strong>Access Level:</strong> <span className="text-orange-600 font-semibold">ROLE-SPECIFIC ONLY</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Key Features */}
        <Card className="border-0 shadow-lg mt-8">
          <CardHeader>
            <CardTitle>Key Features</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">🔐 Automatic Role Detection</h4>
              <p className="text-slate-600">When a user logs in, the system reads their role and automatically shows only the relevant pages.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">🚫 Three-Layer Security</h4>
              <p className="text-slate-600">Sidebar hides unauthorized menus, routes block direct URL access, and layout enforces final checks.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">📊 Role-Based Redirect</h4>
              <p className="text-slate-600">Admin lands on Dashboard, Engineering lands on My Heatmaps, others on Dashboard.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
