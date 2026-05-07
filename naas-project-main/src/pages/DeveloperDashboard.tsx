import { MetricCard } from "@/components/MetricCard";
import { Code, Users, Network, Server, GitBranch, Activity, Database, Settings } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const systemModules = [
  { name: "Operations", status: "Active", routes: 5, color: "bg-green-500" },
  { name: "Finance", status: "Active", routes: 2, color: "bg-green-500" },
  { name: "Engineering", status: "Active", routes: 2, color: "bg-green-500" },
  { name: "Vendors", status: "Active", routes: 3, color: "bg-green-500" },
  { name: "ISP Management", status: "Active", routes: 1, color: "bg-green-500" },
  { name: "FortiManager", status: "Active", routes: 3, color: "bg-green-500" },
  { name: "Network Ops", status: "Active", routes: 1, color: "bg-green-500" },
  { name: "Reports", status: "Active", routes: 1, color: "bg-blue-500" },
];

const roleAccessData = [
  { role: "Management", access: 18 },
  { role: "Developer", access: 18 },
  { role: "Operations", access: 8 },
  { role: "Engineering", access: 4 },
  { role: "Finance", access: 4 },
  { role: "Vendor", access: 3 },
];

const moduleStatusData = [
  { name: "Active", value: 8, fill: "#10b981" },
  { name: "Protected", value: 12, fill: "#6366f1" },
  { name: "Public", value: 2, fill: "#f59e0b" },
];

const DeveloperDashboard = () => {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="h-8 w-8" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground">Developer Dashboard</h1>
          <p className="text-muted-foreground">
            System overview, modules, roles, and access control
          </p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Modules"
          value="8"
          icon={Server}
          description="All systems operational"
        />
        <MetricCard
          title="Total Routes"
          value="22"
          icon={GitBranch}
          description="Protected & public routes"
        />
        <MetricCard
          title="Active Roles"
          value="6"
          icon={Users}
          description="Engineering to Management"
        />
        <MetricCard
          title="API Endpoints"
          value="30+"
          icon={Network}
          description="Backend REST APIs"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Role Access Levels</CardTitle>
            <CardDescription>Number of accessible routes per role</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={roleAccessData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="role" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="access" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Route Protection</CardTitle>
            <CardDescription>Breakdown of route access types</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={moduleStatusData}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {moduleStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* System Modules Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            System Modules
          </CardTitle>
          <CardDescription>Status of all application modules</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {systemModules.map((mod) => (
              <div
                key={mod.name}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${mod.color}`} />
                  <span className="text-sm font-medium">{mod.name}</span>
                </div>
                <Badge variant="secondary">{mod.routes} routes</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Access */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Quick Access
          </CardTitle>
          <CardDescription>Jump to frequently used developer tools</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              { label: "User Management", path: "/users", icon: Users },
              { label: "Network Operations", path: "/network-operations", icon: Network },
              { label: "ISP Management", path: "/isp-management", icon: Activity },
              { label: "Reports", path: "/reports", icon: Activity },
              { label: "FortiManager", path: "/fortimanager", icon: Server },
              { label: "Project Operations", path: "/project-operations", icon: GitBranch },
            ].map(({ label, path, icon: Icon }) => (
              <a
                key={label}
                href={path}
                className="flex items-center gap-3 rounded-lg border p-3 hover:bg-accent transition-colors"
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{label}</span>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeveloperDashboard;
