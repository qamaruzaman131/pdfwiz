import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import Sidebar from "@/components/navigation/sidebar";
import FileUpload from "@/components/ui/file-upload";
import { FileText, X, CheckCircle, AlertCircle } from "lucide-react";

interface UploadFile {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  id: string;
}

export default function Upload() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const [uploadOptions, setUploadOptions] = useState({
    optimizeForWeb: false,
    passwordProtect: false,
    saveToCloud: true,
  });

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

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      return await apiRequest('POST', '/api/files/upload', formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/files'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Upload Successful",
        description: "Your PDF file has been uploaded successfully.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Upload Failed",
        description: "Failed to upload the file. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFilesSelected = (files: File[]) => {
    const newUploadFiles: UploadFile[] = files.map((file) => ({
      file,
      progress: 0,
      status: 'pending',
      id: Math.random().toString(36).substr(2, 9),
    }));

    setUploadFiles((prev) => [...prev, ...newUploadFiles]);
  };

  const removeFile = (id: string) => {
    setUploadFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const uploadFile = async (uploadFile: UploadFile) => {
    try {
      setUploadFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id ? { ...f, status: 'uploading', progress: 0 } : f
        )
      );

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadFiles((prev) =>
          prev.map((f) =>
            f.id === uploadFile.id && f.progress < 90
              ? { ...f, progress: f.progress + 10 }
              : f
          )
        );
      }, 200);

      await uploadMutation.mutateAsync(uploadFile.file);

      clearInterval(progressInterval);
      setUploadFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id
            ? { ...f, status: 'completed', progress: 100 }
            : f
        )
      );
    } catch (error) {
      setUploadFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id ? { ...f, status: 'error', progress: 0 } : f
        )
      );
    }
  };

  const uploadAllFiles = () => {
    uploadFiles
      .filter((f) => f.status === 'pending')
      .forEach((f) => uploadFile(f));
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

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <FileText className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold text-slate-900">Upload PDF Files</h1>
          </div>
        </div>
      </header>

      <div className="flex">
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>Upload PDF Files</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Upload Zone */}
                <FileUpload
                  onFilesSelected={handleFilesSelected}
                  accept=".pdf"
                  maxSize={50 * 1024 * 1024} // 50MB
                  maxFiles={10}
                />

                {/* File List */}
                {uploadFiles.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-slate-900">
                        Upload Queue ({uploadFiles.length} files)
                      </h3>
                      <Button
                        onClick={uploadAllFiles}
                        disabled={
                          uploadFiles.every((f) => f.status !== 'pending') ||
                          uploadMutation.isPending
                        }
                      >
                        Upload All
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {uploadFiles.map((uploadFile) => (
                        <div
                          key={uploadFile.id}
                          className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200"
                        >
                          <div className="flex items-center space-x-3">
                            <FileText className="h-6 w-6 text-red-600" />
                            <div>
                              <p className="font-medium text-slate-900">
                                {uploadFile.file.name}
                              </p>
                              <p className="text-sm text-slate-500">
                                {formatFileSize(uploadFile.file.size)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-3">
                            {uploadFile.status === 'uploading' && (
                              <div className="flex items-center space-x-2">
                                <Progress
                                  value={uploadFile.progress}
                                  className="w-32"
                                />
                                <span className="text-sm text-slate-600">
                                  {uploadFile.progress}%
                                </span>
                              </div>
                            )}

                            {uploadFile.status === 'completed' && (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            )}

                            {uploadFile.status === 'error' && (
                              <AlertCircle className="h-5 w-5 text-red-600" />
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeFile(uploadFile.id)}
                              disabled={uploadFile.status === 'uploading'}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Processing Options */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold text-slate-900 mb-2">
                        Auto-Process
                      </h4>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="optimizeForWeb"
                          checked={uploadOptions.optimizeForWeb}
                          onCheckedChange={(checked) =>
                            setUploadOptions((prev) => ({
                              ...prev,
                              optimizeForWeb: checked as boolean,
                            }))
                          }
                        />
                        <label
                          htmlFor="optimizeForWeb"
                          className="text-sm text-slate-600"
                        >
                          Optimize for web viewing
                        </label>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold text-slate-900 mb-2">Security</h4>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="passwordProtect"
                          checked={uploadOptions.passwordProtect}
                          onCheckedChange={(checked) =>
                            setUploadOptions((prev) => ({
                              ...prev,
                              passwordProtect: checked as boolean,
                            }))
                          }
                        />
                        <label
                          htmlFor="passwordProtect"
                          className="text-sm text-slate-600"
                        >
                          Password protect
                        </label>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <h4 className="font-semibold text-slate-900 mb-2">Storage</h4>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="saveToCloud"
                          checked={uploadOptions.saveToCloud}
                          onCheckedChange={(checked) =>
                            setUploadOptions((prev) => ({
                              ...prev,
                              saveToCloud: checked as boolean,
                            }))
                          }
                        />
                        <label
                          htmlFor="saveToCloud"
                          className="text-sm text-slate-600"
                        >
                          Save to cloud
                        </label>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
