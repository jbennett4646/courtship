import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

// Naming the formats also makes iPhones convert their photos to JPEG.
const FORMATS = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// A handler that also saves the photo says whether that worked.
export type PhotoHandler = (url: string) => void | Promise<boolean>;

// Uploads a chosen photo and hands back its address.
export function useImageUpload(onUploadComplete: PhotoHandler, folder?: string) {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Always call the newest callback: the person may keep typing during an upload.
  const onComplete = useRef(onUploadComplete);
  useEffect(() => {
    onComplete.current = onUploadComplete;
  });

  const onChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return; // closed the picker without choosing
    setMessage(null);

    if (!FORMATS.includes(file.type)) {
      setMessage({ ok: false, text: "Please choose a JPG, PNG, WebP or GIF photo." });
      return;
    }

    setUploading(true);
    try {
      // Each member's photos share a folder, so deleting the account can remove them.
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not signed in");
      const path = `${folder ?? session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${file.type.split("/")[1]}`;
      const bucket = supabase.storage.from("profile-images");
      const { error } = await bucket.upload(path, file);
      if (error) throw error;
      const saved = await onComplete.current(bucket.getPublicUrl(path).data.publicUrl);
      setMessage(
        saved === false
          ? { ok: false, text: "Your photo wasn't saved. Check your connection and choose it again." }
          : { ok: true, text: saved ? "Photo saved." : "Photo uploaded." }
      );
    } catch (error) {
      console.error("Error uploading image:", error);
      const tooBig = /maximum allowed size|too large/i.test((error as Error)?.message ?? "");
      setMessage({
        ok: false,
        text: tooBig
          ? "That photo is too large. Please choose a smaller one."
          : "Your photo didn't upload. Check your connection and choose it again.",
      });
    } finally {
      setUploading(false);
    }
  };

  return { uploading, message, input: { type: "file" as const, accept: FORMATS.join(","), onChange } };
}
