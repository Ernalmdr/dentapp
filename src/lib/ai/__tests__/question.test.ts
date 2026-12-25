import { describe, expect, it } from "vitest";
import { questionPrompt, toClinicQuestion } from "../question";

const today = "2026-12-25"; // a Friday

describe("toClinicQuestion", () => {
  it("turns the named day into days of the calendar", () => {
    expect(toClinicQuestion({ kind: "appointments", day: "this_week" }, today)).toMatchObject({ span: { from: today, days: 3 } });
    expect(toClinicQuestion({ kind: "freeSlots", day: "next_week" }, today)).toMatchObject({ span: { from: "2026-12-28", days: 7 } });
    expect(toClinicQuestion({ kind: "appointments", day: "2026-12-29" }, today)).toMatchObject({ span: { from: "2026-12-29", days: 1 } });
  });
  it("ignores a day that does not exist", () => {
    expect(toClinicQuestion({ kind: "freeSlots", day: "2026-02-31" }, today)).toEqual({ kind: "freeSlots", span: null });
    expect(toClinicQuestion({ kind: "appointments", day: "yakında" }, today)).toMatchObject({ span: { from: today, days: 1 } });
  });
  it("answers nothing outside the known kinds", () => {
    expect(toClinicQuestion({ kind: "none" }, today)).toBeNull();
  });
  it("tells the model which weekday it is", () => {
    expect(questionPrompt("Salı dolu mu?", today)).toContain("2026-12-25 Cuma");
  });
});
