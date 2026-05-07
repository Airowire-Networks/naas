import { LayoutDashboard, Store, Upload, Package, Calendar, FolderKanban, LogOut, Users as UsersIcon, ChevronRight, Map as MapIcon, Wrench, FileText, Settings as SettingsIcon, Tag, Truck, Wifi, Settings, Network, BarChart3 } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { useFeatureFlags } from '@/hooks/useFeatureFlags';
import { supabase } from "@/integrations/supabase/client";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarTrigger,
  useSidebar,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const catalogItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Sales", url: "/sales", icon: Store },
  { 
    title: "Operations", 
    url: "", 
    icon: Package,
    subItems: [
      { title: "Inventory", url: "/inventory", icon: Package },
      { title: "Delivery", url: "/delivery", icon: Package },
      { title: "Labelling", url: "/labelling", icon: Tag }
    ]
  },
  { 
    title: "Finance", 
    url: "", 
    icon: Calendar,
    subItems: [
      { title: "Subscriptions", url: "/subscriptions", icon: Calendar },
      { title: "Invoices", url: "/invoices", icon: FileText }
    ]
  },
  { 
    title: "Project Operations", 
    url: "", 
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
    url: "",
    icon: Wrench,
    subItems: [
  { title: "My Heatmaps", url: "/engineering/my-heatmaps", icon: MapIcon },
  { title: "Device Configurations", url: "/engineering/device-configurations", icon: Package }
    ]
  },
  { title: "Documents", url: "/documents", icon: FileText },
  { 
    title: "Vendors", 
    url: "", 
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
    url: "", 
    icon: SettingsIcon,
    subItems: [
      { title: "Users Management", url: "/users", icon: UsersIcon },
      { title: "Roles Management", url: "/roles", icon: SettingsIcon }
    ]
  }
  ,{ 
    title: "FortiManager",
    url: "",
    icon: Network,
    subItems: [
      { title: "Overview", url: "/fortimanager", icon: Network },
      { title: "Monitoring", url: "/fortimanager/monitoring", icon: Network },
      { title: "Settings", url: "/fortimanager/settings", icon: SettingsIcon }
    ]
  }
];

// Sidebar items allowed per role (by menu title). Admin lists are explicit to exclude engineering routes.
const ROLE_ALLOWED_TITLES: Record<string, string[]> = {
  admin:           ['Dashboard', 'Sales', 'Operations', 'Finance', 'Project Operations', 'Engineering', 'Documents', 'Vendors', 'ISP Management', 'Network Operations', 'Reports', 'Settings', 'FortiManager'],
  operations:      ['Dashboard', 'Sales', 'Operations', 'Documents'],
  finance:         ['Dashboard', 'Sales', 'Finance', 'Documents'],
  project_manager: ['Dashboard', 'Operations', 'Project Operations', 'Vendors', 'Finance', 'Documents'],
  engineering:     ['Dashboard', 'Engineering', 'Documents'],
  vendors:         ['Dashboard', 'Vendors', 'Documents'],
  isp:             ['Dashboard', 'ISP Management', 'Documents'],
  network:         ['Dashboard', 'Network Operations', 'Documents'],
  reports:         ['Dashboard', 'Reports', 'Documents'],
};

export function AppSidebar() {
  const { open } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;
  const { signOut, user, userType } = useAuth();
  const [visibleItems, setVisibleItems] = useState<typeof catalogItems>([]);
  const { has, loading: flagsLoading, flags, hasError: flagsError } = useFeatureFlags();
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    if (!user) {
      setVisibleItems([]);
      setUserRoles([]);
      setUserName("");
      return;
    }

    // Load user roles and name from Django localStorage user
    async function loadUserData() {
      try {
        // Use userType from useAuth (already loaded from localStorage)
        const roleNames = userType ? [userType] : [];
        setUserRoles(roleNames);
        setUserName((user as any).full_name || (user as any).email || "User");
      } catch (e) {
        console.error('Error loading user data:', e);
      }
    }
    loadUserData();
  }, [user, userType]);

  useEffect(() => {
    const alwaysShow = new Set(["FortiManager", "Dashboard", "Sales", "Documents"]); 
    const allowedByRole = userType ? ROLE_ALLOWED_TITLES[userType] : undefined;

    const filtered = catalogItems.filter((item) => {
      // Role-based filter: hide items not in the role's allowed list
      if (allowedByRole && !allowedByRole.includes(item.title)) return false;

      // Always show items in the whitelist regardless of feature flags
      if (alwaysShow.has(item.title)) {
        console.log(`[Sidebar] Showing "${item.title}" (always show item)`);
        return true;
      }

      // If flags are still loading or there was an API error, show all items
      // This prevents the sidebar from hiding items if feature flags fail
      const totalFlags = (flags?.perUser ? Object.keys(flags.perUser).length : 0) + (flags?.global ? Object.keys(flags.global).length : 0);
      if (flagsLoading || totalFlags === 0 || flagsError) {
        if (flagsError) {
          console.warn(`[Sidebar] Feature flags API failed, showing all items for role: ${userType}`);
        }
        return true;
      }

      // Otherwise check if user has feature access
      if (!has(item.title)) return false;
      return true;
    });
    
    console.log('[Sidebar] Visible items:', filtered.map(i => i.title));
    setVisibleItems(filtered);
  }, [user, userType, has, flagsLoading, userRoles, flagsError]);

  const isActive = (path: string) => currentPath === path;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-4 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
            <span className="text-sm font-bold text-primary-foreground">
              {userName.charAt(0).toUpperCase() || "N"}
            </span>
          </div>
          {open && (
            <div className="flex flex-col">
              <button
                className="text-sm font-semibold text-sidebar-foreground text-left hover:underline focus:outline-none"
                onClick={() => navigate("/profile")}
                title="View Profile"
                style={{ background: "none", border: "none", padding: 0, margin: 0, cursor: "pointer" }}
              >
                {userName}
              </button>
              <span className="text-xs text-sidebar-foreground/60">
                {userRoles.length > 0 ? userRoles.map(r => r.charAt(0).toUpperCase() + r.slice(1)).join(", ") : "User"}
              </span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => {
                const hasSubItems = item.subItems && item.subItems.length > 0;
                if (hasSubItems) {
                  return (
                    <Collapsible key={item.title} asChild defaultOpen={currentPath.startsWith(item.url)}>
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton isActive={isActive(item.url)}>
                            <item.icon />
                            <span>{item.title}</span>
                            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.subItems!.map((subItem) => (
                              <SidebarMenuSubItem key={subItem.title}>
                                <SidebarMenuSubButton asChild isActive={isActive(subItem.url)}>
                                  <NavLink to={subItem.url}>
                                    <subItem.icon className="h-4 w-4" />
                                    <span>{subItem.title}</span>
                                  </NavLink>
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
                      <NavLink to={item.url} end>
                        <item.icon />
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <div className="mt-auto border-t border-sidebar-border p-4 space-y-2">
        {open && (
          <Button
            onClick={signOut}
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent"
            size="sm"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        )}
        <SidebarTrigger />
      </div>
    </Sidebar>
  );
}
