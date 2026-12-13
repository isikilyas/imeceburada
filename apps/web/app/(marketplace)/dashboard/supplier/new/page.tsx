"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CreateMaterialListingInput, MATERIAL_TYPES, TURKISH_PROVINCES } from "@imeceburada/shared";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ApiError } from "@/lib/api-client";
import { Field, inputClass, selectClass } from "@/components/form";
import { ProvinceDistrictSelect } from "@/components/province-district-select";
import { CustomTermInput } from "@/components/custom-term-input";
import { FormError } from "@/components/form-error";
import { SubmitButton } from "@/components/submit-button";
import { useRoleGuard } from "@/lib/use-role-guard";

const MAX_PHOTOS = 5;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_SIZE_MB = MAX_SIZE_BYTES / (1024 * 1024);

export default function NewSupplierListingPage() {
  const { authFetch } = useAuth();
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<CreateMaterialListingInput>({
    materialType: MATERIAL_TYPES[0].value,
    city: TURKISH_PROVINCES[0],
    district: "",
    price: 0,
    description: "",
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCustomMaterialType, setShowCustomMaterialType] = useState(false);

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;

    if (photos.length + files.length > MAX_PHOTOS) {
      setError(t("formComponents.photoUploader.tooManyFiles", { max: MAX_PHOTOS }));
      return;
    }
    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError(t("formComponents.photoUploader.invalidFileType"));
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError(t("formComponents.photoUploader.fileTooLarge", { size: MAX_SIZE_MB }));
        return;
      }
    }
    setError(null);
    setPhotos((prev) => [...prev, ...files]);
  }

  function handleRemovePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (photos.length === 0) {
      setError(t("dashboard.supplier.photoRequiredError"));
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const created = await authFetch<{ id: string }>("/material-listings", {
        method: "POST",
        body: JSON.stringify({ ...form, district: form.district || undefined }),
      });
      const formData = new FormData();
      photos.forEach((file) => formData.append("photos", file));
      await authFetch(`/material-listings/${created.id}/photos`, { method: "POST", body: formData });
      queryClient.invalidateQueries({ queryKey: ["my-material-listings"] });
      router.push("/dashboard/supplier");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("dashboard.form.createFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const guard = useRoleGuard("SUPPLIER", t("dashboard.supplier.roleGuard"));
  if (guard) return guard;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-semibold text-silver-300">{t("dashboard.supplier.newListingHeading")}</h1>
      <p className="mb-4 text-xs text-silver-500">{t("dashboard.supplier.publishHint")}</p>
      <form onSubmit={handleCreate} className="space-y-4">
        <Field label={t("filters.material")}>
          <select
            value={form.materialType}
            onChange={(e) => setForm({ ...form, materialType: e.target.value })}
            className={selectClass}
          >
            {MATERIAL_TYPES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label} ({m.unit})
              </option>
            ))}
          </select>
        </Field>
        <div>
          <button
            type="button"
            onClick={() => setShowCustomMaterialType((s) => !s)}
            className="text-xs text-silver-500 hover:text-gold-400"
          >
            {showCustomMaterialType ? "Listeden seç" : "Listede yok mu? Kendi terimini yaz"}
          </button>
          {showCustomMaterialType && (
            <div className="mt-2">
              <CustomTermInput
                type="MATERIAL_TYPE"
                onAdd={(v) => {
                  setForm({ ...form, materialType: v });
                  setShowCustomMaterialType(false);
                }}
              />
            </div>
          )}
        </div>
        <ProvinceDistrictSelect
          city={form.city}
          district={form.district ?? ""}
          onCityChange={(v) => setForm((prev) => ({ ...prev, city: v }))}
          onDistrictChange={(v) => setForm((prev) => ({ ...prev, district: v }))}
          allowEmptyDistrict
        />
        <Field label={t("dashboard.supplier.unitPriceLabel")}>
          <input
            type="number"
            min={1}
            required
            value={form.price || ""}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            className={inputClass}
          />
        </Field>
        <Field label={t("dashboard.supplier.descriptionLabel")}>
          <textarea
            required
            minLength={10}
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label={t("dashboard.supplier.photosLabel")}>
          <div className="flex flex-wrap gap-2">
            {photos.map((file, index) => (
              <div key={`${file.name}-${index}`} className="group relative h-20 w-20 overflow-hidden rounded-md border border-ink-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={URL.createObjectURL(file)} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(index)}
                  className="absolute right-0.5 top-0.5 rounded-full bg-ink-950/80 px-1.5 text-xs text-silver-300 opacity-0 transition hover:text-red-400 group-hover:opacity-100"
                  aria-label={t("formComponents.tradeCategory.remove")}
                >
                  ×
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-20 w-20 items-center justify-center rounded-md border border-dashed border-ink-700 text-xs text-silver-500 transition hover:border-gold-500 hover:text-gold-400"
              >
                {`+ ${t("formComponents.photoUploader.uploadListing")}`}
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-silver-600">
            {t("formComponents.photoUploader.countHint", { count: photos.length, max: MAX_PHOTOS })}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handlePhotoChange}
            className="hidden"
          />
        </Field>
        <FormError error={error} />
        <SubmitButton
          isSubmitting={isSubmitting}
          idleLabel={t("dashboard.form.publish")}
          busyLabel={t("dashboard.form.creating")}
        />
      </form>
    </div>
  );
}
