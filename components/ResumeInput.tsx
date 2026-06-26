"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import FileDropzone from "@/components/FileDropzone";
import type { DocumentSource, ExtractedDocument } from "@/types";

export interface ResumeInputValue {
  text: string;
  source: DocumentSource;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
}

interface ResumeInputProps {
  value: ResumeInputValue;
  onChange: (value: ResumeInputValue) => void;
  disabled?: boolean;
}

/**
 * Reusable resume input: lets the user either upload a file (PDF/DOCX/TXT,
 * extracted server-side) or paste text manually. Reports the current value
 * (text + source metadata) to the parent. Used by both the analyze and
 * job-matching flows.
 */
export default function ResumeInput({ value, onChange, disabled }: ResumeInputProps) {
  const [tab, setTab] = useState<DocumentSource>(value.source ?? "upload");
  const [fileName, setFileName] = useState<string | null>(value.fileName ?? null);
  const [extracting, setExtracting] = useState(false);

  const handleFileSelected = async (file: File) => {
    setExtracting(true);
    setFileName(file.name);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/extract", { method: "POST", body: formData });
      const data = (await res.json()) as ExtractedDocument | { error: string };

      if (!res.ok || "error" in data) {
        throw new Error("error" in data ? data.error : "Failed to extract text");
      }

      onChange({
        text: data.text,
        source: "upload",
        fileName: data.fileName,
        fileType: data.fileType,
        fileSize: data.fileSize,
      });
      toast.success(`Extracted text from ${data.fileName}`);
    } catch (err) {
      setFileName(null);
      toast.error(err instanceof Error ? err.message : "Failed to read file");
    } finally {
      setExtracting(false);
    }
  };

  const handleClearFile = () => {
    setFileName(null);
    onChange({ text: "", source: "upload" });
  };

  const handlePaste = (text: string) => {
    onChange({ text, source: "manual" });
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as DocumentSource)}
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="upload" disabled={disabled}>
          Upload File
        </TabsTrigger>
        <TabsTrigger value="manual" disabled={disabled}>
          Paste Text
        </TabsTrigger>
      </TabsList>

      <TabsContent value="upload" className="space-y-3">
        <FileDropzone
          onFileSelected={handleFileSelected}
          onClear={handleClearFile}
          selectedFileName={fileName}
          loading={extracting}
          disabled={disabled}
        />
        {value.source === "upload" && value.text && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Extracted text (editable)
            </label>
            <Textarea
              value={value.text}
              onChange={(e) =>
                onChange({ ...value, text: e.target.value, source: "upload" })
              }
              className="min-h-[180px] text-sm"
              disabled={disabled}
            />
          </div>
        )}
      </TabsContent>

      <TabsContent value="manual">
        <Textarea
          placeholder="Paste your resume text here..."
          className="min-h-[260px]"
          value={value.source === "manual" ? value.text : ""}
          onChange={(e) => handlePaste(e.target.value)}
          disabled={disabled}
        />
      </TabsContent>
    </Tabs>
  );
}
