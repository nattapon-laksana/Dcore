"use client";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import {
  LayoutDashboard,
  Gamepad2,
  Users,
  BarChart3,
  LogOut,
  ShoppingCart,
  Wallet,
  ChevronDown,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import Link from "next/link";
import { useState } from "react";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { title: string; href: string }[];
}

const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Market Management", href: "/market-management", icon: ShoppingCart,
    children: [
      { title: "Order List", href: "/market-management" },
      { title: "Marketplace Items", href: "/market-management/items" },
      { title: "Transfer Balance", href: "/market-management/transfer-balance" },
    ],
  },
  {
    title: "User Management", href: "/user-management", icon: Users,
    children: [
      { title: "KYC", href: "/user-management/kyc" },
      { title: "User Information", href: "/user-management" },
    ],
  },
  {
    title: "Game Setting", href: "/game-setting", icon: Gamepad2,
    children: [
      { title: "Category Management", href: "/game-setting/categories" },
      { title: "Gaming", href: "/game-setting/games" },
    ],
  },
  {
    title: "Asset Management", href: "/asset-management", icon: Wallet,
    children: [
      { title: "Withdraw Management", href: "/asset-management/withdraw" },
      { title: "Fee Configuration", href: "/asset-management/fee-config" },
      { title: "Top-up Ammonite Coin", href: "/asset-management/topup" },
    ],
  },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navItems.forEach((item) => {
      if (item.children && pathname.startsWith(item.href)) {
        initial[item.href] = true;
      }
    });
    return initial;
  });

  function toggleMenu(href: string) {
    setOpenMenus((prev) => ({ ...prev, [href]: !prev[href] }));
  }

  async function handleLogout() {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <h1 className="text-lg font-bold text-primary">DCORE</h1>
        <p className="text-xs text-muted-foreground">Admin Backoffice</p>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  {item.children ? (
                    <>
                      <SidebarMenuButton
                        isActive={pathname.startsWith(item.href)}
                        onClick={() => toggleMenu(item.href)}
                      >
                        <span className="flex items-center gap-2 w-full">
                          <item.icon className="h-4 w-4" />
                          <span className="flex-1">{item.title}</span>
                          <ChevronDown className={`h-3 w-3 transition-transform ${openMenus[item.href] ? "rotate-180" : ""}`} />
                        </span>
                      </SidebarMenuButton>
                      {openMenus[item.href] && (
                        <SidebarMenuSub>
                          {item.children.map((child) => {
                            const isChildActive = child.href === item.href
                              ? pathname === child.href
                              : pathname.startsWith(child.href);
                            return (
                              <SidebarMenuSubItem key={child.href}>
                                <SidebarMenuSubButton
                                  isActive={isChildActive}
                                  className={isChildActive ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium border-l-2 border-sidebar-primary" : ""}
                                  render={<Link href={child.href} />}
                                >
                                  {child.title}
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            );
                          })}
                        </SidebarMenuSub>
                      )}
                    </>
                  ) : (
                    <SidebarMenuButton isActive={pathname.startsWith(item.href)}>
                      <Link href={item.href} className="flex items-center gap-2 w-full">
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
