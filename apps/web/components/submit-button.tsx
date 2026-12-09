interface SubmitButtonProps {
  isSubmitting: boolean;
  idleLabel: string;
  busyLabel: string;
  className?: string;
}

/** Formlarda tekrarlanan "Kaydet/Yayınla" gönder butonu. */
export function SubmitButton({ isSubmitting, idleLabel, busyLabel, className = "" }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={isSubmitting}
      className={`w-full rounded-md bg-gold-500 py-2.5 font-medium text-ink-950 hover:bg-gold-400 disabled:opacity-60 ${className}`.trim()}
    >
      {isSubmitting ? busyLabel : idleLabel}
    </button>
  );
}
