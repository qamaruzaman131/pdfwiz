import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Upload, FileText, AlertCircle } from "lucide-react";

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  className?: string;
}

export default function FileUpload({
  onFilesSelected,
  accept = ".pdf",
  maxSize = 50 * 1024 * 1024, // 50MB
  maxFiles = 10,
  className = "",
}: FileUploadProps) {
  const [errors, setErrors] = useState<string[]>([]);

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: any[]) => {
      setErrors([]);

      if (rejectedFiles.length > 0) {
        const newErrors: string[] = [];
        rejectedFiles.forEach((rejected) => {
          rejected.errors.forEach((error: any) => {
            switch (error.code) {
              case 'file-too-large':
                newErrors.push(`${rejected.file.name} is too large (max ${Math.round(maxSize / 1024 / 1024)}MB)`);
                break;
              case 'file-invalid-type':
                newErrors.push(`${rejected.file.name} is not a valid PDF file`);
                break;
              case 'too-many-files':
                newErrors.push(`Too many files selected (max ${maxFiles})`);
                break;
              default:
                newErrors.push(`${rejected.file.name} could not be uploaded`);
            }
          });
        });
        setErrors(newErrors);
      }

      if (acceptedFiles.length > 0) {
        onFilesSelected(acceptedFiles);
      }
    },
    [onFilesSelected, maxSize, maxFiles]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxSize,
    maxFiles,
    multiple: maxFiles > 1,
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={className}>
      <div
        {...getRootProps()}
        className={`pdf-upload-zone border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-primary bg-primary/5'
            : 'border-slate-300 hover:border-primary'
        }`}
      >
        <input {...getInputProps()} />
        <div className="max-w-md mx-auto">
          <Upload className="h-16 w-16 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            {isDragActive ? 'Drop your PDF files here' : 'Drop your PDF files here'}
          </h3>
          <p className="text-slate-600 mb-4">
            or click to browse and select files
          </p>
          <Button type="button" className="mb-4">
            Choose Files
          </Button>
          <p className="text-sm text-slate-500">
            Supports PDF files up to {formatFileSize(maxSize)}. Maximum {maxFiles} files at once.
          </p>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center mb-2">
            <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
            <h4 className="text-sm font-semibold text-red-800">Upload Errors</h4>
          </div>
          <ul className="text-sm text-red-700 space-y-1">
            {errors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
