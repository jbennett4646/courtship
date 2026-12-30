import Head from "next/head";
import { useImageUpload } from "@/hooks/useImageUpload";
import { cn } from "@/lib/utils";

export const HEART = "M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z";

export const Fonts = ({ families }: { families: string }) => (
  <Head>
    <link key="join-fonts" rel="stylesheet" href={`https://fonts.googleapis.com/css2?${families}&display=swap`} />
  </Head>
);

export const BackButton = ({ onClick, label, className }: { onClick: () => void; label: string; className?: string }) => (
  <button type="button" onClick={onClick} aria-label={label} className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-current", className)}>
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  </button>
);

// A photo frame that opens the photo picker. `children` shows while it's empty.
export function PhotoFrame({ value, onChange, folder, className, children }: { value?: string; folder?: string; onChange: (url: string) => void; className?: string; children: React.ReactNode }) {
  const { uploading, message, input } = useImageUpload(onChange, folder);
  return (
    <div className="flex flex-col items-center gap-3">
      <label className={cn("relative block cursor-pointer overflow-hidden focus-within:ring-4 focus-within:ring-stone-900", className)}>
        <span className="sr-only">{value ? "Change your photo" : "Add a photo"}</span>
        <input {...input} disabled={uploading} className="sr-only" />
        {uploading ? (
          <span role="status" className="flex h-full w-full items-center justify-center text-lg font-bold">Uploading...</span>
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Your photo" className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex h-full w-full flex-col items-center justify-center">{children}</span>
        )}
      </label>
      {message && !message.ok && <p role="alert" className="max-w-xs rounded-lg bg-white px-3 py-2 text-center text-base font-medium text-red-700">{message.text}</p>}
    </div>
  );
}
