import { expect, it } from "vitest";
import { suggestPatient } from "../xray-agents";

const patients = [
  { id: "a", name: "Ali Kaya", hsNo: "HS-10248", tcNo: "10000000146" },
  { id: "b", name: "Ayşe Demir", hsNo: "HS-10249", tcNo: "10000000214" },
];

it.each([
  ["10248.png", "a"],
  ["Kaya_Ali_HS-10248/pano 2026-12-26.png", "a"],
  ["10000000214_01.jpg", "b"],
  // Part of a longer number, no number, and two patients: no suggestion.
  ["1024800.png", undefined],
  ["pano.png", undefined],
  ["10248-10249.png", undefined],
])("%s → %s", (fileName, id) => {
  expect(suggestPatient(fileName, patients)?.patientId).toBe(id);
});
