/** Formlarda tekrarlanan hata mesajı satırı. */
export function FormError({ error }: { error?: string | null }) {
  if (!error) return null;
  return <p className="text-sm text-red-400">{error}</p>;
}
