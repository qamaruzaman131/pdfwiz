import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Home,
  Upload,
  FolderOpen,
  History,
  Edit,
  RefreshCw,
  Combine,
  GitMerge,
} from "lucide-react";

export default function Sidebar() {
  const [location, setLocation] = useLocation();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, href: '/' },
    { id: 'upload', label: 'Upload Files', icon: Upload, href: '/upload' },
    { id: 'files', label: 'My Files', icon: FolderOpen, href: '/files' },
    { id: 'history', label: 'Recent Activity', icon: History, href: '/history' },
  ];

  const tools = [
    { id: 'editor', label: 'PDF Editor', icon: Edit, href: '/editor' },
    { id: 'converter', label: 'Converter', icon: RefreshCw, href: '/convert' },
    { id: 'compress', label: 'Combine', icon: Combine, href: '/compress' },
    { id: 'merge', label: 'Merge/Split', icon: GitMerge, href: '/merge' },
  ];

  const isActive = (href: string) => {
    if (href === '/') {
      return location === '/';
    }
    return location.startsWith(href);
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-screen">
      <nav className="p-4">
        <div className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.id}
                variant="ghost"
                className={cn(
                  "w-full justify-start space-x-3",
                  isActive(item.href) && "pdf-sidebar-active"
                )}
                onClick={() => setLocation(item.href)}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 mt-4">
          <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2 px-3">
            Tools
          </h3>
          <div className="space-y-1">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Button
                  key={tool.id}
                  variant="ghost"
                  className={cn(
                    "w-full justify-start space-x-3",
                    isActive(tool.href) && "pdf-sidebar-active"
                  )}
                  onClick={() => setLocation(tool.href)}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tool.label}</span>
                </Button>
              );
            })}
          </div>
        </div>
      </nav>
    </aside>
  );
}
