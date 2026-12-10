"use client";

import { Field, inputClass } from "@/components/form";
import { useLocale } from "@/lib/i18n/locale-context";

interface CorporateFieldsPanelProps {
  descriptionLabel: string;
  descriptionPlaceholder?: string;
  description: string;
  onDescriptionChange: (value: string) => void;
  authorizedPersonName: string;
  onAuthorizedPersonNameChange: (value: string) => void;
  taxOffice: string;
  onTaxOfficeChange: (value: string) => void;
  taxNumber: string;
  onTaxNumberChange: (value: string) => void;
  mersisNumber: string;
  onMersisNumberChange: (value: string) => void;
  website: string;
  onWebsiteChange: (value: string) => void;
  companyEmail: string;
  onCompanyEmailChange: (value: string) => void;
  hasActivityCertificate: boolean;
  onHasActivityCertificateChange: (value: boolean) => void;
  /** Bireysel İş Veren (tüzel kişiliği olmayan ev/mülk sahibi) hesaplar için
   * vergi dairesi/vergi no/MERSIS/faaliyet belgesi gibi kurumsal alanlar
   * anlamsız — bu durumda gizlenir. */
  hideTaxFields?: boolean;
}

/**
 * Firma/Taşeron/Tedarikçi Hesabım panellerinin "Kurumsal" sekmesinde
 * tekrar eden alanlar (açıklama, yetkili kişi, vergi/mersis, website,
 * firma e-postası, faaliyet belgesi) — sadece açıklama metni/placeholder'ı
 * paneller arasında farklılaşır.
 */
export function CorporateFieldsPanel({
  descriptionLabel,
  descriptionPlaceholder,
  description,
  onDescriptionChange,
  authorizedPersonName,
  onAuthorizedPersonNameChange,
  taxOffice,
  onTaxOfficeChange,
  taxNumber,
  onTaxNumberChange,
  mersisNumber,
  onMersisNumberChange,
  website,
  onWebsiteChange,
  companyEmail,
  onCompanyEmailChange,
  hasActivityCertificate,
  onHasActivityCertificateChange,
  hideTaxFields = false,
}: CorporateFieldsPanelProps) {
  const { t } = useLocale();
  return (
    <>
      <Field label={descriptionLabel}>
        <textarea
          rows={3}
          placeholder={descriptionPlaceholder}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label={t("accountPanel.corporate.authorizedPersonLabel")}>
        <input
          value={authorizedPersonName}
          onChange={(e) => onAuthorizedPersonNameChange(e.target.value)}
          className={inputClass}
        />
      </Field>
      {!hideTaxFields && (
        <>
          <Field label={t("accountPanel.corporate.taxOfficeLabel")}>
            <input value={taxOffice} onChange={(e) => onTaxOfficeChange(e.target.value)} className={inputClass} />
          </Field>
          <Field label={t("accountPanel.corporate.taxNumberLabel")}>
            <input value={taxNumber} onChange={(e) => onTaxNumberChange(e.target.value)} className={inputClass} />
          </Field>
          <Field label={t("accountPanel.corporate.mersisLabel")}>
            <input
              value={mersisNumber}
              onChange={(e) => onMersisNumberChange(e.target.value)}
              className={inputClass}
            />
          </Field>
        </>
      )}
      <Field label={t("accountPanel.corporate.websiteLabel")}>
        <input value={website} onChange={(e) => onWebsiteChange(e.target.value)} className={inputClass} />
      </Field>
      <Field label={t("accountPanel.corporate.companyEmailLabel")}>
        <input
          type="email"
          value={companyEmail}
          onChange={(e) => onCompanyEmailChange(e.target.value)}
          className={inputClass}
        />
      </Field>
      {!hideTaxFields && (
        <label className="flex items-center gap-2 text-sm text-silver-400">
          <input
            type="checkbox"
            checked={hasActivityCertificate}
            onChange={(e) => onHasActivityCertificateChange(e.target.checked)}
          />
          {t("accountPanel.certs.activityCertificate")}
        </label>
      )}
    </>
  );
}
