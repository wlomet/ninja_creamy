interface ConfirmButtonProps {
  label: string
  message: string
  onConfirm: () => void
  className?: string
}

export function ConfirmButton({ label, message, onConfirm, className = 'danger' }: ConfirmButtonProps) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (window.confirm(message)) {
          onConfirm()
        }
      }}
    >
      {label}
    </button>
  )
}
