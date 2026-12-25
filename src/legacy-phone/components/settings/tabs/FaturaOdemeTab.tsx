"use client";

import React from "react";
import { Receipt, CreditCard } from "lucide-react";
import type { BillingSettings } from "@/lib/settings-types";
import {
  SettingsCard,
  SettingsField,
  SettingsToggleRow,
  settingsSelectClass,
} from "@/legacy-phone/components/settings/SettingsUI";

interface FaturaOdemeTabProps {
  value: BillingSettings;
  onChange: (val: BillingSettings) => void;
}

const INVOICE_TYPES = ["Eski Tip / Basılı", "e-Fatura", "e-Arşiv"];
const VAT_OPTIONS = ["%0", "%1", "%10", "%20"];

const PAYMENT_METHOD_ITEMS: Array<{
  key: keyof BillingSettings["paymentMethods"];
  title: string;
}> = [
  { key: "cash", title: "Nakit" },
  { key: "card", title: "Kredi / Banka Kartı" },
  { key: "bankTransfer", title: "Havale / EFT" },
];

export default function FaturaOdemeTab({ value, onChange }: FaturaOdemeTabProps) {
  const updateField = <K extends keyof BillingSettings>(
    key: K,
    fieldValue: BillingSettings[K]
  ) => {
    onChange({ ...value, [key]: fieldValue });
  };

  const updatePaymentMethod = (
    key: keyof BillingSettings["paymentMethods"],
    checked: boolean
  ) => {
    onChange({
      ...value,
      paymentMethods: {
        ...value.paymentMethods,
        [key]: checked,
      },
    });
  };

  return (
    <div className="space-y-5">
      <SettingsCard
        icon={Receipt}
        title="Fatura Ayarları"
        description="Yeni faturalar için varsayılan değerler."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SettingsField label="Fatura Türü">
            <select
              value={value.invoiceType}
              onChange={(e) => updateField("invoiceType", e.target.value)}
              className={settingsSelectClass}
            >
              {INVOICE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </SettingsField>

          <SettingsField label="Varsayılan KDV">
            <select
              value={value.defaultVat}
              onChange={(e) => updateField("defaultVat", e.target.value)}
              className={settingsSelectClass}
            >
              {VAT_OPTIONS.map((vat) => (
                <option key={vat} value={vat}>
                  {vat}
                </option>
              ))}
            </select>
          </SettingsField>
        </div>

      </SettingsCard>

      <SettingsCard
        icon={CreditCard}
        title="Ödeme Yöntemleri"
        description="Alınan Paralar ekranında seçilebilecek ödeme tipleri."
      >
        <div>
          {PAYMENT_METHOD_ITEMS.map((item, idx) => (
            <SettingsToggleRow
              key={item.key}
              title={item.title}
              checked={value.paymentMethods[item.key]}
              onChange={(checked) => updatePaymentMethod(item.key, checked)}
              noBorder={idx === PAYMENT_METHOD_ITEMS.length - 1}
            />
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}
