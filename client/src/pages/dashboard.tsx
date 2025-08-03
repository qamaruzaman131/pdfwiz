import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Sidebar from "@/components/navigation/sidebar";
import { 
  FileText, 
  Cloud, 
  CheckSquare, 
  Download,
  Upload,
  Edit,
  RefreshCw,
  Combine,
  MoreVertical,
  Share
} from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats"],
    retry: false,
  });

  const { data: files, isLoading: filesLoading } = useQuery({
    queryKey: ["/api/files"],
    retry: false,
  });

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'upload':
        setLocation('/upload');
        break;
      case 'edit':
        setLocation('/editor');
        break;
      case 'convert':
        // Handle conversion
        break;
      case 'compress':
        // Handle compression
        break;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Modified 1 day ago';
    if (diffDays < 7) return `Modified ${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <FileText className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold text-slate-900">PDFTools Pro</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Button
                variant="ghost"
                className="flex items-center space-x-2"
                onClick={() => window.location.href = "/api/logout"}
              >
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user?.firstName?.[0] || user?.email?.[0] || 'U'}
                  </span>
                </div>
                <span className="text-sm font-medium text-slate-700">
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.email || 'User'}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 p-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-slate-600">Total Files</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? '-' : stats?.totalFiles || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Cloud className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-slate-600">Storage Used</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? '-' : formatFileSize(stats?.storageUsed || 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <CheckSquare className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-slate-600">Tasks Today</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? '-' : stats?.tasksToday || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Download className="h-6 w-6 text-orange-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-slate-600">Downloads</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? '-' : stats?.totalDownloads || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button
                  variant="outline"
                  className="flex flex-col items-center p-4 h-auto space-y-2 bg-primary/5 hover:bg-primary/10"
                  onClick={() => handleQuickAction('upload')}
                >
                  <Upload className="h-8 w-8 text-primary" />
                  <span className="text-sm font-medium">Upload PDF</span>
                </Button>

                <Button
                  variant="outline"
                  className="flex flex-col items-center p-4 h-auto space-y-2 bg-green-50 hover:bg-green-100"
                  onClick={() => handleQuickAction('edit')}
                >
                  <Edit className="h-8 w-8 text-green-600" />
                  <span className="text-sm font-medium">Edit PDF</span>
                </Button>

                <Button
                  variant="outline"
                  className="flex flex-col items-center p-4 h-auto space-y-2 bg-purple-50 hover:bg-purple-100"
                  onClick={() => handleQuickAction('convert')}
                >
                  <RefreshCw className="h-8 w-8 text-purple-600" />
                  <span className="text-sm font-medium">Convert</span>
                </Button>

                <Button
                  variant="outline"
                  className="flex flex-col items-center p-4 h-auto space-y-2 bg-orange-50 hover:bg-orange-100"
                  onClick={() => handleQuickAction('compress')}
                >
                  <Combine className="h-8 w-8 text-orange-600" />
                  <span className="text-sm font-medium">Combine</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Files */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Files</CardTitle>
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {filesLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-3 py-3">
                      <div className="w-10 h-10 bg-slate-200 rounded-lg animate-pulse" />
                      <div className="flex-1">
                        <div className="h-4 bg-slate-200 rounded animate-pulse mb-2" />
                        <div className="h-3 bg-slate-200 rounded animate-pulse w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : files?.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">No files uploaded yet</p>
                  <Button
                    className="mt-4"
                    onClick={() => handleQuickAction('upload')}
                  >
                    Upload your first PDF
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {files?.slice(0, 5).map((file: any) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between py-3 border-b border-slate-100 last:border-b-0"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                          <FileText className="h-6 w-6 text-red-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">
                            {file.originalName}
                          </p>
                          <p className="text-sm text-slate-500">
                            {formatDate(file.updatedAt)} • {formatFileSize(file.fileSize)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button size="sm" variant="ghost">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost">
                          <Share className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
