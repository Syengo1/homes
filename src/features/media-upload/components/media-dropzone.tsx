"use client";

import { useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { ImagePlus, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { registerListingMediaAction } from "../actions";

interface MediaDropzoneProps {
  listingId: string;
  listingTitle: string;
  onUploadComplete: () => void;
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 1600, height: 1067 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export function MediaDropzone({
  listingId,
  listingTitle,
  onUploadComplete,
}: MediaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((file) => {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`Skipped "${file.name}": unsupported format.`);
        return false;
      }
      if (file.size > 20 * 1024 * 1024) {
        toast.error(`Skipped "${file.name}": exceeds 20 MB limit.`);
        return false;
      }
      return true;
    });

    if (files.length === 0) return;

    const supabase = createClient();
    let uploadedCount = 0;

    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      setProgressLabel(
        `Compressing & uploading ${idx + 1} of ${files.length}...`
      );

      try {
        const compressed = await imageCompression(file, {
          maxSizeMB: 1.2,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
          fileType: "image/webp",
        });

        const { width, height } = await readImageDimensions(compressed);
        const fileId = crypto.randomUUID();
        const storagePath = `${listingId}/${fileId}.webp`;

        const { error: uploadError } = await supabase.storage
          .from("listing-media")
          .upload(storagePath, compressed, {
            contentType: "image/webp",
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) {
          toast.error(`Upload failed for "${file.name}": ${uploadError.message}`);
          continue;
        }

        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
        const res = await registerListingMediaAction({
          listingId,
          storagePath,
          altText: `${listingTitle} — ${cleanName}`,
          width,
          height,
        });

        if (res.error) {
          toast.error(res.error);
        } else {
          uploadedCount += 1;
        }
      } catch {
        toast.error(`Could not process "${file.name}".`);
      }
    }

    setProgressLabel(null);
    if (uploadedCount > 0) {
      toast.success(
        `Uploaded ${uploadedCount} optimized photo${uploadedCount === 1 ? "" : "s"}.`
      );
      onUploadComplete();
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          void processFiles(e.dataTransfer.files);
        }
      }}
      onClick={() => !progressLabel && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !progressLabel) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      aria-label="Upload listing photos"
      className={`group flex cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed px-6 py-12 text-center transition-colors ${
        isDragging
          ? "border-primary bg-muted/70"
          : "border-border bg-card hover:border-foreground/40 hover:bg-muted/35"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void processFiles(e.target.files);
            e.target.value = "";
          }
        }}
      />

      {progressLabel ? (
        <>
          <Loader2
            className="size-8 animate-spin text-foreground"
            strokeWidth={1.25}
          />
          <p className="mt-4 text-xs font-medium tracking-[0.16em] text-foreground uppercase">
            {progressLabel}
          </p>
        </>
      ) : (
        <>
          <div className="flex size-12 items-center justify-center rounded-full border border-border bg-background text-foreground transition-transform duration-300 group-hover:scale-105">
            {isDragging ? (
              <Upload className="size-5" strokeWidth={1.25} />
            ) : (
              <ImagePlus className="size-5" strokeWidth={1.25} />
            )}
          </div>
          <p className="mt-4 font-display text-xl text-foreground">
            Drop Architectural Photos Here
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Auto-compressed to crisp WebP (max 1920px) before upload • Drag to
            reorder below
          </p>
        </>
      )}
    </div>
  );
}