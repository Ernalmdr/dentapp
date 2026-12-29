"use client";

import React from "react";

import { EARNINGS_BASES, EARNINGS_BASIS_LABELS, type EarningsBasis } from "@/lib/earnings";
import type { BillingSettings, EarningsSettings } from "@/lib/settings-types";
import {
  SettingsSection,
  SettingsField,
  SettingsToggleRow,
  settingsSelectClass,
} from "@/components/settings/SettingsUI";

interface FaturaOdemeTabProps {
  value: BillingSettings;
  onChange: (val: BillingSettings) => void;
  earnings: EarningsSettings;
  onEarningsChange: (val: EarningsSettings) => void;
}

const VAT_OPTIONS = ["%0", "%1", "%10", "%20"];

const PAYMENT_METHOD_ITEMS: Array<{
  key: keyof BillingSettings["paymentMethods"];
  title: string;
}> = [
  { key: "cash", title: "Nakit" },
  { key: "card", title: "Kredi / Banka Kartı" },
  { key: "bankTransfer", title: "Havale / EFT" },
];

export default function FaturaOdemeTab({ value, onChange, earnings, onEarningsChange }: FaturaOdemeTabProps) {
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

      <SettingsSection
        title="Hekim Hakedişi"
        description="Hekimlere ay ay ödenecek tutarın hesabı. Kural değişikliği geçmiş ayların hesabına da uygulanır. Hekimlerin oranı Hakediş sayfasından girilir."
      >
        <SettingsToggleRow
          title="Hakediş Sayfası"
          description="Hekimlerine yüzdeyle ödeme yapan klinikler için. Kapalıyken sayfa menüde görünmez; girilmiş oranlar silinmez."
          checked={earnings.enabled}
          onChange={(enabled) => onEarningsChange({ ...earnings, enabled })}
        />
        {earnings.enabled && (
          <>
            <SettingsField label="Hesaplanacak Tutar" className="pt-3.5 sm:max-w-xs">
              <select
                value={earnings.basis}
                onChange={(e) => onEarningsChange({ ...earnings, basis: e.target.value as EarningsBasis })}
                className={settingsSelectClass}
              >
                {EARNINGS_BASES.map((basis) => (
                  <option key={basis} value={basis}>
                    {EARNINGS_BASIS_LABELS[basis]}
                  </option>
                ))}
              </select>
            </SettingsField>
            <SettingsToggleRow
              title="KDV Düşülsün"
              description="Oran, KDV çıktıktan sonra kalan tutara uygulanır. Tahsilatta varsayılan KDV oranı, tedavide tedavinin kendi oranı kullanılır."
              checked={earnings.deductVat}
              onChange={(deductVat) => onEarningsChange({ ...earnings, deductVat })}
            />
            <SettingsToggleRow
              title="Laboratuvar Ücreti Düşülsün"
              description="Hekimin o ay tamamlanan laboratuvar işlerinin ücreti, oran uygulanmadan önce düşülür. Ücret Laboratuvar sayfasındaki iş kaydından okunur."
              checked={earnings.deductLab}
              onChange={(deductLab) => onEarningsChange({ ...earnings, deductLab })}
            />
          </>
        )}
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
