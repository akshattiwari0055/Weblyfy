"use client";

import * as React from "react";
import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

interface MenuImageUploaderProps {
  organisationId: string;
  folder: string;
  label: string;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  className?: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
]);

export function MenuImageUploader({
  organisationId,
  folder,
  label,
  value,
  onChange,
  className,
}: MenuImageUploaderProps) {
  const [uploading, setUploading] = React.useState(false);

  async function handleFile(file: File) {
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error("Only PNG, JPEG, WEBP, or AVIF images are allowed.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image must be under 5 MB.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }

    setUploading(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${organisationId}/${folder}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabase.storage
      .from("menu-assets")
      .upload(path, file, { upsert: false });

    if (error) {
      setUploading(false);
      toast.error(error.message);
      return;
    }

    const { data } = supabase.storage.from("menu-assets").getPublicUrl(path);
    setUploading(false);
    onChange(data.publicUrl);
    toast.success(`${label} uploaded.`);
  }

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs font-medium text-foreground">{label}</p>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/40">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={label}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-muted">
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5 text-[#E62E4D]" />
                <span>{value ? "Replace" : "Upload"}</span>
              </>
            )}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.avif"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = "";
              }}
            />
          </label>

          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
