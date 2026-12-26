"use client";

import React from "react";

import type { BillingSettings } from "@/lib/settings-types";
import {
  SettingsSection,
  SettingsField,
  SettingsToggleRow,
  settingsSelectClass,
} from "@/components/settings/SettingsUI";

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
    <div className="space-y-10">
      <SettingsSection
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

      </SettingsSection>

      <SettingsSection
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
      </SettingsSection>

      <SettingsSection title="Laboratuvar Ücretleri" description="Dış laboratuvara ödenen ücretin gidere nasıl yazılacağı.">
        <SettingsToggleRow
          title="İş tamamlanınca gideri otomatik oluştur"
          description="Açıkken, ücreti yazılmış her iş tamamlandığında ödeme bekleyen bir gider açılır. Laboratuvar ay sonunda toplu fatura kesiyorsa kapalı bırakınız ve faturayı Gider Kartı'ndan giriniz; ikisi birlikte yapılırsa aynı tutar iki kez yazılır."
          checked={value.labFeeAsExpense}
          onChange={(checked) => updateField("labFeeAsExpense", checked)}
          noBorder
        />
      </SettingsSection>
    </div>
  );
}
