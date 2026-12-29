import { WaxSeal } from "@/components/WaxSeal"
import { ProfilePhoto } from "@/components/ProfilePhoto"
import { useToast } from "@/components/ui/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, seal, person, ...props }) {
        return (
          <Toast key={id} {...props}>
            {person ? (
              <ProfilePhoto person={person} className="h-14 w-14 rounded-full text-xl sm:h-16 sm:w-16" />
            ) : (
              <WaxSeal mark={seal ?? (props.variant === "destructive" ? "alert" : "check")} className="h-14 w-14 sm:h-16 sm:w-16" />
            )}
            <div className="grid min-w-0 flex-1 gap-0.5">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
              {action}
            </div>
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
