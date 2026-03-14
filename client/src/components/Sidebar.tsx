import { Link, useLocation } from "wouter";
import { 
  BarChart3, 
  Calendar, 
  MessageSquare, 
  MessageCircle, 
  Plus,
  Settings,
  TrendingUp,
  User,
  Link2,
  LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Social Dashboard", path: "/", icon: BarChart3 },
  { name: "Content Calendar", path: "/calendar", icon: Calendar },
  { name: "Social Messages", path: "/messages", icon: MessageSquare },
  { name: "Social Comments", path: "/comments", icon: MessageCircle },
  { name: "Upload Posts", path: "/upload", icon: Plus },
  { name: "Connect Socials", path: "/connect", icon: Link2 },
];

const bottomNavigation = [
  { name: "Analytics", path: "/analytics", icon: TrendingUp },
  { name: "Settings", path: "/settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <div className="sidebar fixed inset-y-0 left-0 z-50 w-64 flex flex-col">
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-sidebar-border">
        <h1 className="text-xl font-bold text-sidebar-foreground">SocialFlow</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.path;
          
          return (
            <Link key={item.name} href={item.path}>
              <div
                className={cn(
                  "sidebar-nav-item",
                  isActive && "active"
                )}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.name}
              </div>
            </Link>
          );
        })}

        {/* Divider */}
        <div className="pt-6 mt-6 border-t border-sidebar-border">
          {bottomNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <Link key={item.name} href={item.path}>
                <div
                  className={cn(
                    "sidebar-nav-item",
                    isActive && "active"
                  )}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {user?.profileImageUrl ? (
              <img 
                src={user.profileImageUrl} 
                alt="Profile" 
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-primary-foreground" />
              </div>
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-sidebar-foreground">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}`
                  : user?.email || 'User'
                }
              </p>
              <p className="text-xs text-sidebar-foreground opacity-75">SocialFlow</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.location.href = '/api/logout'}
            className="text-sidebar-foreground hover:text-red-500"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
