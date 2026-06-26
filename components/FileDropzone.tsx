"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // keep in sync with lib/extract-text.ts
const ACCEPT = ".pdf,.docx,.txt";
const ACCEPTED_EXT = [".pdf", ".docx", ".doc", ".txt"];

interface FileDropzoneProps {
  onFileSelected: (file: File) => void;
  onClear: () => void;
  selectedFileName?: string | null;
  loading?: boolean;
  disabled?: boolean;
}

function isAccepted(file: File): boolean {
  const name = file.name.toLowerCase();
  return ACCEPTED_EXT.some((ext) => name.endsWith(ext));
}

/** Reusable drag-and-drop / click file picker with client-side validation. */
export default function FileDropzone({
  onFileSelected,
  onClear,
  selectedFileName,
  loading = false,
  disabled = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndSelect = (file: File) => {
    setError(null);
    if (!isAccepted(file)) {
      setError("Unsupported file type. Use PDF, DOCX, or TXT.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max 5 MB.`);
      return;
    }
    onFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled || loading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSelect(file);
  };

  const handleClear = () => {
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
    onClear();
  };

  if (selectedFileName) {
    return (
      <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          {loading ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />
          ) : (
            <FileText className="h-5 w-5 shrink-0 text-primary" />
          )}
          <span className="truncate text-sm font-medium">{selectedFileName}</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={handleClear}
          disabled={loading}
          aria-label="Remove file"
        >
          <X />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !loading) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        disabled={disabled || loading}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors",
          "hover:border-primary/50 hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60",
          dragOver ? "border-primary bg-accent/60" : "border-input"
        )}
      >
        <UploadCloud className="h-8 w-8 text-muted-foreground" />
        <span className="text-sm font-medium">
          Drag &amp; drop or <span className="text-primary underline">browse</span>
        </span>
        <span className="text-xs text-muted-foreground">PDF, DOCX, or TXT — up to 5 MB</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) validateAndSelect(file);
        }}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
