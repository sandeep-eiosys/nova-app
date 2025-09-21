import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { NotificationCenter } from "@/components/notifications";
import { User, Settings, LogOut, ChevronDown, Menu, Grid2x2 } from "lucide-react";
import { navigate } from "wouter/use-browser-location";

interface HeaderProps {
  onProfileClick: () => void;
  sidebarCollapsed: boolean;
  onMobileMenuToggle?: () => void;
}

export default function Header({
  onProfileClick,
  sidebarCollapsed,
  onMobileMenuToggle,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-primary/10 text-primary border-primary/20";
      case "manager":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "member":
        return "bg-muted text-muted-foreground border-border";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <header
      className={cn(
        "fixed top-0 right-0 h-16 z-50 bg-card/95 backdrop-blur-sm border-b border-border shadow-soft transition-all-smooth",
        // Desktop header positioning
        sidebarCollapsed ? "md:left-16" : "md:left-64",
        // Mobile header - full width
        "left-0 md:left-auto"
      )}
    >
      <div className="flex justify-between items-center h-16 px-4 md:px-6">
        {/* Mobile menu button and title */}
        <div className="flex items-center gap-3 md:gap-0 flex-1">
          {/* Mobile hamburger menu */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden"
            onClick={onMobileMenuToggle}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="text-base md:text-lg font-semibold text-foreground truncate">
            Nova
          </div>
        </div>

        {/* Right side - notifications and user menu */}
        <div className="flex items-center space-x-2 md:space-x-4">
          {/* User Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center space-x-2 md:space-x-3 transition-all-smooth"
              >
                <Avatar className="h-7 w-7 md:h-8 md:w-8">
                  <AvatarImage src={user?.profilePictureUrl} alt={user?.name} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                    {user?.name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden lg:block text-left">
                  <div className="text-sm font-medium text-foreground">
                    {user?.name}
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs mt-0.5",
                      getRoleColor(user?.role || "")
                    )}
                  >
                    {user?.role}
                  </Badge>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground hidden md:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
              <DropdownMenuItem
                onClick={onProfileClick}
                className="cursor-pointer"
              >
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate("/eisenhower-matrix")}
                className="cursor-pointer"
              >
                <Grid2x2 className="mr-2 h-4 w-4" />
                <span>Eisenhower Matrix</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
