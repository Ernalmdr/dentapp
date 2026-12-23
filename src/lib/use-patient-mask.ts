"use client";

import { useLocalStorageState } from "./use-local-storage";

/**
 * "Hasta verilerini maskele" (Ayarlar > Güvenlik): hides part of the identity and phone numbers in
 * lists on this browser, e.g. for a screen patients can see.
 */
export const usePatientMask = () => useLocalStorageState<boolean>("dentapp_mask_patient_data", false);
