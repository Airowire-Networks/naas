import {
  LayoutDashboard, Store, Package, Calendar, FolderKanban,
  LogOut, Users as UsersIcon, ChevronRight, Map as MapIcon,
  Wrench, FileText, Settings as SettingsIcon, Tag, Truck,
  Wifi, Settings, Network, BarChart3
} from "lucide-react";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, SidebarMenuSub, SidebarMenuSubItem,
  SidebarMenuSubButton, SidebarTrigger, useSidebar, SidebarHeader,
} from "@/components/ui/sidebar";

import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";


// ================= MENU =================
const catalogItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Sales Management", url: "/sales-management", icon: Store },

  {
    title: "Operations",
    url: "/operations",
    icon: Package,
    subItems: [
      { title: "Inventory", url: "/inventory", icon: Package },
      { title: "Delivery", url: "/delivery", icon: Package },
      { title: "Labelling", url: "/labelling", icon: Tag }
    ]
  },

  {
    title: "Finance",
    url: "/finance",
    icon: Calendar,
    subItems: [
      { title: "Subscriptions", url: "/subscriptions", icon: Calendar },
      { title: "Invoices", url: "/invoices", icon: FileText }
    ]
  },

  {
    title: "Project Operations",
    url: "/project-manager",
    icon: FolderKanban,
    subItems: [
      { title: "Dashboard", url: "/project-manager/dashboard", icon: LayoutDashboard },
      { title: "Add Store", url: "/add-store", icon: Store },
      { title: "HeatMaps", url: "/project-manager/load-site", icon: MapIcon },
      { title: "Onboard Store", url: "/project-operations", icon: Settings },
      { title: "Additional Assets", url: "/additional-assets", icon: Package }
    ]
  },

  {
    title: "Engineering",
    url: "/engineering",
    icon: Wrench,
    subItems: [
      { title: "My Heatmaps", url: "/engineering/my-heatmaps", icon: MapIcon },
      { title: "Device Configurations", url: "/engineering/device-configurations", icon: Package }
    ]
  },

  { title: "Documents", url: "/documents", icon: FileText },

  {
    title: "Vendors",
    url: "/vendors/overview",
    icon: Truck,
    subItems: [
      { title: "Overview", url: "/vendors/overview", icon: Truck },
      { title: "Vendor Management", url: "/vendors", icon: Truck },
      { title: "Vendor Board", url: "/vendors/board", icon: Truck }
    ]
  },

  { title: "ISP Management", url: "/isp-management", icon: Wifi },
  { title: "Network Operations", url: "/network-operations", icon: Network },
  { title: "Reports", url: "/reports", icon: BarChart3 },

  {
    title: "Settings",
    url: "/settings",
    icon: SettingsIcon,
    subItems: [
      { title: "Users", url: "/users", icon: UsersIcon }
    ]
  },

  {
    title: "FortiManager",
    url: "/fortimanager",
    icon: Network,
    subItems: [
      { title: "Overview", url: "/fortimanager", icon: Network },
      { title: "Monitoring", url: "/fortimanager/monitoring", icon: Network },
      { title: "Settings", url: "/fortimanager/settings", icon: SettingsIcon }
    ]
  }
];


// ================= ROLE FILTER =================
const ROLE_ALLOWED_TITLES: Record<string, string[]> = {
  admin: ['Dashboard','Sales Management','Operations','Finance','Project Operations','Engineering','Documents','Vendors','ISP Management','Network Operations','Reports','Settings','FortiManager'],
  operations: ['Dashboard','Sales Management','Operations','Documents'],
  finance: ['Dashboard','Sales Management','Finance','Documents'],
  project_manager: ['Dashboard','Operations','Project Operations','Vendors','Finance','Documents'],
  engineering: ['Dashboard','Engineering','Documents'],
};


// ================= COMPONENT =================
export function AppSidebar() {
  const { open } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();

  const { signOut, user, userType } = useAuth();
  const { has, loading: flagsLoading, flags } = useFeatureFlags();

  const [visibleItems, setVisibleItems] = useState<typeof catalogItems>([]);
  const [userName, setUserName] = useState("");

  // ===== USER =====
  useEffect(() => {
    if (!user) return;
    setUserName((user as any).full_name || (user as any).email || "User");
  }, [user]);

  // ===== FILTER MENU =====
  useEffect(() => {
    const allowed = userType ? ROLE_ALLOWED_TITLES[userType] : undefined;

    const filtered = catalogItems.filter(item => {
      if (allowed && !allowed.includes(item.title)) return false;
      return true;
    });

    setVisibleItems(filtered);
  }, [userType]);

  const isActive = (path: string) => location.pathname === path;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-4 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500 text-white">
            {userName.charAt(0).toUpperCase()}
          </div>

          {open && (
            <div>
              <button
                onClick={() => navigate("/profile")}
                className="text-sm font-semibold"
              >
                {userName}
              </button>
              <div className="text-xs text-gray-400">{userType}</div>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>

              {visibleItems.map(item => {
                const hasSub = item.subItems && item.subItems.length > 0;

                if (hasSub) {
                  return (
                    <Collapsible key={item.title} asChild defaultOpen>
                      <SidebarMenuItem>

                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton>
                            <item.icon />
                            <span>{item.title}</span>
                            <ChevronRight className="ml-auto" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.subItems!.map(sub => (
                              <SidebarMenuSubItem key={sub.title}>
                                <SidebarMenuSubButton asChild isActive={isActive(sub.url)}>
                                  <Link to={sub.url}>
                                    <sub.icon className="h-4 w-4" />
                                    <span>{sub.title}</span>
                                  </Link>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        </CollapsibleContent>

                      </SidebarMenuItem>
                    </Collapsible>
                  );
                }

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive(item.url)}>
                      <Link to={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}

            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <div className="mt-auto p-4">
        {open && (
          <Button onClick={signOut} variant="ghost" className="w-full">
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        )}
        <SidebarTrigger />
      </div>
    </Sidebar>
  );
}
