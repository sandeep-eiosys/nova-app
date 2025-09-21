import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  Building,
  FolderOpen,
  CheckSquare,
  BarChart3,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Calendar,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard, page: "dashboard" },
  { name: "User Management", href: "/users", icon: Users, page: "users" },
  {
    name: "Departments",
    href: "/departments",
    icon: Building,
    page: "departments",
  },
  { name: "Templates", href: "/templates", icon: FileText, page: "templates" },
  { name: "Clients", href: "/clients", icon: Users, page: "clients" },
  { name: "Projects", href: "/projects", icon: FolderOpen, page: "projects" },
  { name: "Reports", href: "/reports", icon: BarChart3, page: "reports" },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    page: "settings",
    hasSubmenu: true,
    submenu: [
      {
        name: "Business Calendar",
        href: "/settings/business-calendar",
        icon: Calendar,
        page: "business-calendar",
      },
    ],
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  isMobileOpen?: boolean;
  onMobileToggle?: () => void;
}

export default function Sidebar({
  isCollapsed,
  onToggle,
  isMobileOpen = false,
  onMobileToggle,
}: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const { canViewPage } = useRBAC();
  const [openSubmenus, setOpenSubmenus] = useState<string[]>([]);

  const toggleSubmenu = (itemName: string) => {
    setOpenSubmenus((prev) =>
      prev.includes(itemName)
        ? prev.filter((name) => name !== itemName)
        : [...prev, itemName],
    );
  };

  const isSubmenuOpen = (itemName: string) => openSubmenus.includes(itemName);

  const handleLinkClick = () => {
    // Close mobile menu when link is clicked
    if (onMobileToggle && isMobileOpen) {
      onMobileToggle();
    }
  };

  return (
    <nav
      className={cn(
        "fixed left-0 top-0 z-50 h-screen bg-sidebar border-r border-sidebar-border shadow-elegant transition-all-smooth fixed overflow-hidden",
        // Desktop behavior
        "md:z-40",
        isCollapsed ? "md:w-16" : "md:w-64",
        // Mobile behavior
        "w-64",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
      )}
    >
      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-sidebar-accent/20 via-transparent to-sidebar-accent/10"></div>
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-primary/5 to-transparent"></div>

      {/* Content wrapper with relative positioning */}
      <div className="relative z-10 h-full flex flex-col">
        {/* Logo and Toggle */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-sidebar-border bg-sidebar-accent/20">
          {!isCollapsed && (
            <div className="flex items-center space-x-3 animate-fade-in">
              <div className="flex-shrink-0">
                <img
                  src="https://www.eiosys.com/wp-content/uploads/2021/09/image-69.png"
                  alt="Eiosys Logo"
                  className="h-8 w-auto"
                />
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="ml-auto text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all-smooth"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-4">
          <ul className={cn("space-y-1", isCollapsed ? "px-2" : "px-4")}>
            {navigation.map((item) => {
              if (!canViewPage(item.page)) return null;

              const isActive =
                location === item.href ||
                (item.href !== "/" && location.startsWith(item.href));
              const isSubmenuItemActive = item.submenu?.some(
                (subItem) => location === subItem.href,
              );
              const shouldHighlight = isActive || isSubmenuItemActive;

              // Handle items with submenus
              if (item.hasSubmenu && item.submenu) {
                const submenuOpen = isSubmenuOpen(item.name);

                const ParentItem = (
                  <button
                    onClick={() => toggleSubmenu(item.name)}
                    className={cn(
                      "w-full flex items-center rounded-lg transition-all-smooth group relative",
                      isCollapsed
                        ? "justify-center p-3"
                        : "px-3 py-2.5 space-x-3",
                      shouldHighlight
                        ? "bg-primary text-primary-foreground shadow-soft"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      "focus:outline-none focus:ring-2 focus:ring-sidebar-ring focus:ring-offset-2 focus:ring-offset-sidebar",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "flex-shrink-0 transition-transform group-hover:scale-110",
                        isCollapsed ? "h-5 w-5" : "h-5 w-5",
                      )}
                    />
                    {!isCollapsed && (
                      <>
                        <span className="font-medium truncate animate-fade-in flex-1 text-left">
                          {item.name}
                        </span>
                        {submenuOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </>
                    )}
                    {shouldHighlight && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-foreground rounded-l-full animate-fade-in" />
                    )}
                  </button>
                );

                if (isCollapsed) {
                  return (
                    <li key={item.name}>
                      <Tooltip>
                        <TooltipTrigger asChild>{ParentItem}</TooltipTrigger>
                        <TooltipContent side="right" className="ml-2">
                          {item.name}
                        </TooltipContent>
                      </Tooltip>
                    </li>
                  );
                }

                return (
                  <li key={item.name}>
                    {ParentItem}
                    {/* Submenu */}
                    {submenuOpen && !isCollapsed && (
                      <ul className="mt-1 ml-6 space-y-1 animate-fade-in">
                        {item.submenu.map((subItem) => {
                          const isSubActive = location === subItem.href;
                          return (
                            <li key={subItem.name}>
                              <Link href={subItem.href}>
                                <a
                                  className={cn(
                                    "flex items-center px-3 py-2 rounded-lg transition-all-smooth group text-sm",
                                    isSubActive
                                      ? "bg-primary text-primary-foreground shadow-soft"
                                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                                    "focus:outline-none focus:ring-2 focus:ring-sidebar-ring focus:ring-offset-2 focus:ring-offset-sidebar",
                                  )}
                                >
                                  <subItem.icon className="h-4 w-4 mr-3 flex-shrink-0" />
                                  <span className="font-medium truncate">
                                    {subItem.name}
                                  </span>
                                </a>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              }

              // Handle regular navigation items
              const NavigationItem = (
                <Link href={item.href}>
                  <a
                    className={cn(
                      "flex items-center rounded-lg transition-all-smooth group relative",
                      isCollapsed
                        ? "justify-center p-3"
                        : "px-3 py-2.5 space-x-3",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-soft"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      "focus:outline-none focus:ring-2 focus:ring-sidebar-ring focus:ring-offset-2 focus:ring-offset-sidebar",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "flex-shrink-0 transition-transform group-hover:scale-110",
                        isCollapsed ? "h-5 w-5" : "h-5 w-5",
                      )}
                    />
                    {!isCollapsed && (
                      <span className="font-medium truncate animate-fade-in">
                        {item.name}
                      </span>
                    )}
                    {isActive && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-foreground rounded-l-full animate-fade-in" />
                    )}
                  </a>
                </Link>
              );

              if (isCollapsed) {
                return (
                  <li key={item.name}>
                    <Tooltip>
                      <TooltipTrigger asChild>{NavigationItem}</TooltipTrigger>
                      <TooltipContent side="right" className="ml-2">
                        {item.name}
                      </TooltipContent>
                    </Tooltip>
                  </li>
                );
              }

              return <li key={item.name}>{NavigationItem}</li>;
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
