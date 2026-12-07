"use client";

import { useEffect, useState } from "react";
import { TRADE_CATEGORIES, TRADE_FIELDS } from "@imeceburada/shared";
import { Field, selectClass } from "@/components/form";
import { CustomTermInput } from "@/components/custom-term-input";
import { useLocale } from "@/lib/i18n/locale-context";

interface TradeCategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  allowEmpty?: boolean;
  /** Verilirse sadece bu etiketteki Alan'lar gösterilir (üyelik türüne göre daraltma). */
  allowedFieldLabels?: string[];
}

function findLocation(value: string) {
  for (const field of TRADE_FIELDS) {
    for (const branch of field.branches) {
      if (branch.professions.some((p) => p.value === value)) {
        return { fieldLabel: field.label, branchLabel: branch.label };
      }
    }
  }
  return null;
}

function normalizeTr(s: string) {
  return s.toLocaleLowerCase("tr-TR").trim();
}

function searchProfessions(query: string) {
  const q = normalizeTr(query);
  if (q.length < 2) return [];
  return TRADE_CATEGORIES.filter((p) => normalizeTr(p.label).includes(q)).slice(0, 8);
}

export function TradeCategorySelect({
  value,
  onChange,
  allowEmpty = false,
  allowedFieldLabels,
}: TradeCategorySelectProps) {
  const { t } = useLocale();
  const fields = allowedFieldLabels
    ? TRADE_FIELDS.filter((f) => allowedFieldLabels.includes(f.label))
    : TRADE_FIELDS;
  const located = findLocation(value);
  const [fieldLabel, setFieldLabel] = useState(
    located?.fieldLabel ?? (allowEmpty ? "" : fields[0].label),
  );
  const [branchLabel, setBranchLabel] = useState(
    located?.branchLabel ?? (allowEmpty ? "" : fields[0].branches[0].label),
  );
  const [showCustom, setShowCustom] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loc = findLocation(value);
    if (loc) {
      setFieldLabel(loc.fieldLabel);
      setBranchLabel(loc.branchLabel);
    }
  }, [value]);

  const searchResults = searchProfessions(search);

  function handleSearchSelect(professionValue: string) {
    onChange(professionValue);
    setSearch("");
  }

  const field = fields.find((f) => f.label === fieldLabel);
  const branches = field?.branches ?? [];
  const branch = branches.find((b) => b.label === branchLabel);
  const professions = branch?.professions ?? [];

  function handleFieldChange(nextFieldLabel: string) {
    setFieldLabel(nextFieldLabel);
    const nextField = fields.find((f) => f.label === nextFieldLabel);
    const nextBranch = nextField?.branches[0];
    if (allowEmpty || !nextBranch) {
      setBranchLabel("");
      onChange("");
    } else {
      setBranchLabel(nextBranch.label);
      onChange(nextBranch.professions[0]?.value ?? "");
    }
  }

  function handleBranchChange(nextBranchLabel: string) {
    setBranchLabel(nextBranchLabel);
    const nextBranch = branches.find((b) => b.label === nextBranchLabel);
    if (allowEmpty || !nextBranch) {
      onChange("");
    } else {
      onChange(nextBranch.professions[0]?.value ?? "");
    }
  }

  return (
    <div className="space-y-3">
      <Field label={t("formComponents.tradeCategory.search")}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("formComponents.tradeCategory.searchPlaceholder")}
          className={selectClass}
        />
        {search.trim().length >= 2 && (
          <div className="mt-1 overflow-hidden rounded-md border border-ink-700">
            {searchResults.length === 0 ? (
              <div className="px-3 py-2 text-xs text-silver-500">{t("formComponents.tradeCategory.noResults")}</div>
            ) : (
              searchResults.map((p) => {
                const loc = findLocation(p.value);
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => handleSearchSelect(p.value)}
                    className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-ink-800"
                  >
                    <span className="text-silver-200">{p.label}</span>
                    {loc && (
                      <span className="text-xs text-silver-500">
                        {loc.fieldLabel} › {loc.branchLabel}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </Field>
      <Field label={t("formComponents.tradeCategory.field")}>
        <select value={fieldLabel} onChange={(e) => handleFieldChange(e.target.value)} className={selectClass}>
          {allowEmpty && <option value="">{t("formComponents.tradeCategory.allFields")}</option>}
          {fields.map((f) => (
            <option key={f.label} value={f.label}>
              {f.icon} {f.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("formComponents.tradeCategory.branch")}>
        <select
          value={branchLabel}
          onChange={(e) => handleBranchChange(e.target.value)}
          disabled={!fieldLabel}
          className={selectClass}
        >
          {allowEmpty && <option value="">{t("formComponents.tradeCategory.allBranches")}</option>}
          {branches.map((b) => (
            <option key={b.label} value={b.label}>
              {b.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("formComponents.tradeCategory.profession")}>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={!branchLabel}
          className={selectClass}
        >
          {allowEmpty && <option value="">{t("formComponents.tradeCategory.allProfessions")}</option>}
          {professions.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
      <div>
        <button
          type="button"
          onClick={() => setShowCustom((s) => !s)}
          className="text-xs text-silver-500 hover:text-gold-400"
        >
          {showCustom ? "Listeden seç" : "Listede yok mu? Kendi terimini yaz"}
        </button>
        {showCustom && (
          <div className="mt-2">
            <CustomTermInput
              type="TRADE_PROFESSION"
              onAdd={(v) => {
                onChange(v);
                setShowCustom(false);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}