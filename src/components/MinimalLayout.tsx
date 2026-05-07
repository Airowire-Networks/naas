import { ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ChatWindow } from "@/components/ChatWindow";

interface MinimalLayoutProps {
  children: ReactNode;
}

export function MinimalLayout({ children }: MinimalLayoutProps) {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
        <ChatWindow />
      </div>
    </SidebarProvider>
  );
}
