"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  LayoutDashboard,
  Folder,
  Server,
  TriangleAlert,
  ScrollText,
  Brain,
  Settings,
} from "lucide-react";

import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const upcomingItems = [
  { title: "Projects", icon: Folder },
  { title: "Services", icon: Server },
  { title: "Incidents", icon: TriangleAlert },
  { title: "Logs", icon: ScrollText },
  { title: "AI Analysis", icon: Brain },
  { title: "Settings", icon: Settings },
];

// Render the navigation for protected pages.
export function DashboardSidebar() {
  const pathname = usePathname();
  const isActive = pathname === "/dashboard";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
          <Activity className="size-6 shrink-0" />
          <span className="font-semibold group-data-[collapsible=icon]:hidden">
            Ops Center
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>

          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isActive}
                tooltip="Dashboard"
                render={<Link href="/dashboard" />}
              >
                <LayoutDashboard />
                <span>Dashboard</span>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {upcomingItems.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton disabled>
                  <item.icon />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}