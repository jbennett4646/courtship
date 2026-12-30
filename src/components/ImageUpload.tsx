import { Input } from "@/components/ui/input"
import { useImageUpload, type PhotoHandler } from "@/hooks/useImageUpload"

interface ImageUploadProps {
  onUploadComplete: PhotoHandler;
  buttonLabel?: string; // shows one button instead of the browser's file box
}

export function ImageUpload({ onUploadComplete, buttonLabel }: ImageUploadProps) {
  const { uploading, message, input } = useImageUpload(onUploadComplete)

  return (
    <div>
      {uploading ? (
        <div role="status">Uploading...</div>
      ) : buttonLabel ? (
        <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-stone-400 bg-white px-3.5 font-semibold hover:bg-stone-50 focus-within:ring-2 focus-within:ring-rose-700">
          {buttonLabel}
          <input {...input} className="sr-only" />
        </label>
      ) : (
        <Input {...input} aria-label="Choose a photo" />
      )}
      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`mt-2 text-sm ${message.ok ? 'text-green-600' : 'text-red-600'}`}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}
