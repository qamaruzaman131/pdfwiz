import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FileText, ChevronLeft, ChevronRight } from "lucide-react";

interface PdfViewerProps {
  file: any;
  zoom: number;
  activeTool: string;
  annotations: any[];
  onPageChange: (page: number) => void;
}

export default function PdfViewer({
  file,
  zoom,
  activeTool,
  annotations,
  onPageChange,
}: PdfViewerProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = file?.pageCount || 1;

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      onPageChange(newPage);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      {/* Page Navigation */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <Button
          size="sm"
          variant="outline"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        
        <span className="text-sm text-slate-600">
          Page {currentPage} of {totalPages}
        </span>
        
        <Button
          size="sm"
          variant="outline"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* PDF Canvas */}
      <div 
        className="relative bg-slate-50 min-h-[600px] flex items-center justify-center"
        style={{ transform: `scale(${zoom / 100})` }}
      >
        {/* Placeholder for PDF content - in a real app, this would use PDF.js */}
        <div className="w-full max-w-2xl aspect-[8.5/11] bg-white border border-slate-200 rounded-lg shadow-sm p-8 mx-4">
          <div className="h-full border-2 border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center">
            <FileText className="h-16 w-16 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center mb-2">
              PDF content will be rendered here
            </p>
            <p className="text-sm text-slate-400 text-center">
              Canvas-based PDF viewer with editing capabilities
            </p>
            <div className="mt-8 space-y-2 text-center">
              <p className="text-sm text-slate-600">
                <strong>Active Tool:</strong> {activeTool}
              </p>
              <p className="text-sm text-slate-600">
                <strong>Zoom:</strong> {zoom}%
              </p>
              <p className="text-sm text-slate-600">
                <strong>File:</strong> {file?.originalName}
              </p>
            </div>
          </div>
        </div>

        {/* Annotations overlay - would be positioned absolutely over PDF content */}
        {annotations.map((annotation, index) => (
          <div
            key={annotation.id || index}
            className="absolute border border-primary bg-primary/10 rounded"
            style={{
              left: `${annotation.position?.x || 0}px`,
              top: `${annotation.position?.y || 0}px`,
              width: `${annotation.position?.width || 100}px`,
              height: `${annotation.position?.height || 20}px`,
            }}
          >
            {annotation.content && (
              <div className="text-xs p-1 text-primary">
                {annotation.content}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
