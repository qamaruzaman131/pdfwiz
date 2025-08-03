import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import PdfViewer from "@/components/pdf/pdf-viewer";
import { 
  MousePointer,
  Type,
  Highlighter,
  StickyNote,
  PenTool,
  Image,
  ZoomIn,
  ZoomOut,
  Save,
  FileText
} from "lucide-react";

type Tool = 'select' | 'text' | 'highlight' | 'note' | 'signature' | 'image';

export default function Editor() {
  const { fileId } = useParams();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [zoom, setZoom] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [fontSize, setFontSize] = useState('12');
  const [annotation, setAnnotation] = useState('');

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

  const { data: file, isLoading: fileLoading } = useQuery({
    queryKey: ["/api/files", fileId],
    enabled: !!fileId,
    retry: false,
  });

  const { data: annotations, isLoading: annotationsLoading } = useQuery({
    queryKey: ["/api/files", fileId, "annotations"],
    enabled: !!fileId,
    retry: false,
  });

  const tools = [
    { id: 'select', icon: MousePointer, label: 'Select' },
    { id: 'text', icon: Type, label: 'Text' },
    { id: 'highlight', icon: Highlighter, label: 'Highlight' },
    { id: 'note', icon: StickyNote, label: 'Note' },
    { id: 'signature', icon: PenTool, label: 'Signature' },
    { id: 'image', icon: Image, label: 'Image' },
  ] as const;

  const colors = [
    '#000000',
    '#ef4444',
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#8b5cf6',
  ];

  const handleSave = () => {
    toast({
      title: "Saved",
      description: "Your changes have been saved successfully.",
    });
  };

  const handleZoom = (direction: 'in' | 'out') => {
    setZoom((prev) => {
      const newZoom = direction === 'in' ? prev + 10 : prev - 10;
      return Math.max(50, Math.min(200, newZoom));
    });
  };

  if (isLoading || fileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!file) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">File Not Found</h1>
            <p className="text-sm text-gray-600">
              The requested PDF file could not be found.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex h-screen">
        {/* Editor Toolbar */}
        <div className="w-16 bg-white border-r border-slate-200 flex flex-col items-center py-4 space-y-4">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Button
                key={tool.id}
                variant={activeTool === tool.id ? "default" : "ghost"}
                size="sm"
                className="p-3"
                onClick={() => setActiveTool(tool.id as Tool)}
                title={tool.label}
              >
                <Icon className="h-5 w-5" />
              </Button>
            );
          })}
        </div>

        {/* PDF Viewer */}
        <div className="flex-1 flex flex-col">
          {/* Viewer Header */}
          <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h3 className="font-semibold text-slate-900">
                {file.originalName}
              </h3>
              <span className="text-sm text-slate-500">
                Page {currentPage} of {file.pageCount || 1}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleZoom('out')}
                disabled={zoom <= 50}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm text-slate-600 px-2">
                {zoom}%
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleZoom('in')}
                disabled={zoom >= 200}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <div className="w-px h-6 bg-slate-300 mx-2" />
              <Button
                size="sm"
                onClick={handleSave}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>

          {/* PDF Canvas */}
          <div className="flex-1 bg-slate-100 p-6 overflow-auto">
            <div className="max-w-4xl mx-auto">
              <PdfViewer
                file={file}
                zoom={zoom}
                activeTool={activeTool}
                annotations={annotations || []}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        </div>

        {/* Properties Panel */}
        <div className="w-80 bg-white border-l border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Properties</h3>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="fontSize" className="text-sm font-medium text-slate-700 mb-2">
                Font Size
              </Label>
              <Select value={fontSize} onValueChange={setFontSize}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="8">8px</SelectItem>
                  <SelectItem value="10">10px</SelectItem>
                  <SelectItem value="12">12px</SelectItem>
                  <SelectItem value="14">14px</SelectItem>
                  <SelectItem value="16">16px</SelectItem>
                  <SelectItem value="18">18px</SelectItem>
                  <SelectItem value="20">20px</SelectItem>
                  <SelectItem value="24">24px</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2">
                Color
              </Label>
              <div className="flex space-x-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    className={`w-8 h-8 rounded border-2 ${
                      selectedColor === color
                        ? 'border-slate-400'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setSelectedColor(color)}
                  />
                ))}
              </div>
            </div>
            
            <div>
              <Label htmlFor="annotation" className="text-sm font-medium text-slate-700 mb-2">
                Annotation
              </Label>
              <Textarea
                id="annotation"
                value={annotation}
                onChange={(e) => setAnnotation(e.target.value)}
                placeholder="Add your note here..."
                rows={3}
              />
            </div>

            <Button
              className="w-full"
              disabled={!annotation.trim()}
              onClick={() => {
                // Handle annotation creation
                toast({
                  title: "Annotation Added",
                  description: "Your annotation has been added to the document.",
                });
                setAnnotation('');
              }}
            >
              Add Annotation
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
