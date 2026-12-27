"use client";

import * as React from "react";
import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

interface BrandImageUploaderProps {
  organisationId: string;
  folder: string;
  label: string;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  aspect?: "square" | "wide";
}

export function BrandImageUploader({
  organisationId,
  folder,
  label,
  value,
  onChange,
  aspect = "square",
}: BrandImageUploaderProps) {
  const [isUploading, setIsUploading] = React.useState(false);

  async function handleFileSelect(file: File) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }

    setIsUploading(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${organisationId}/${folder}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabase.storage
      .from("brand-assets")
      .upload(path, file, { upsert: false });

    if (error) {
      setIsUploading(false);
      toast.error(error.message);
      return;
    }

    const { data } = supabase.storage.from("brand-assets").getPublicUrl(path);
    setIsUploading(false);
    onChange(data.publicUrl);
    toast.success(`${label} uploaded.`);
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-foreground">{label}</p>
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/30",
          aspect === "wide" ? "h-36 w-full" : "h-28 w-28"
        )}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt={label}
            className="h-full w-full object-cover"
          />
        ) : (
          <ImageIcon className="h-6 w-6 text-muted-foreground" />
        )}
      </div>

      <div className="flex items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-muted">
          {isUploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>{value ? "Replace" : "Upload"}</span>
            </>
          )}
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg"
            className="sr-only"
            disabled={isUploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileSelect(f);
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
  );
}
