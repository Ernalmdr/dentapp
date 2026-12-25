import { describe, expect, it } from "vitest";
import { addMonthsIso, recallList, type RecallCandidate } from "../recall";

const today = "2026-12-24";
const patient = (id: string, patch: Partial<RecallCandidate>): RecallCandidate => ({
  id, name: id, phone: "0", controlPeriod: null, lastVisit: null, lastCall: null, treatments: [], ...patch,
});

describe("addMonthsIso", () => {
  it("crosses the year and stops at the end of a short month", () => {
    expect(addMonthsIso("2026-11-15", 3)).toBe("2027-02-15");
    expect(addMonthsIso("2026-08-31", 6)).toBe("2027-02-28");
  });
});

describe("recallList", () => {
  it("lists a control only after its day has passed", () => {
    const list = recallList(
      [
        patient("geçti", { controlPeriod: "6 Ay", lastVisit: "2026-06-23" }),
        patient("bugün", { controlPeriod: "6 Ay", lastVisit: "2026-06-24" }),
        patient("periyotsuz", { lastVisit: "2020-01-01" }),
        patient("hiç gelmemiş", { controlPeriod: "3 Ay" }),
      ],
      today,
    );
    expect(list).toMatchObject([{ id: "geçti", reason: "control", since: "2026-12-23", treatments: [] }]);
  });

  it("puts unfinished treatments first, then the longest wait", () => {
    const list = recallList(
      [
        patient("plan", { treatments: [{ name: "İmplant", status: "Planlandı", since: "2026-01-01" }] }),
        patient("kontrol", { controlPeriod: "3 Ay", lastVisit: "2026-01-01" }),
        patient("onay", { treatments: [{ name: "Kron", status: "Onaylandı", since: "2026-05-01" }] }),
        patient("yarım-yeni", { treatments: [{ name: "Kanal", status: "Devam Ediyor", since: "2026-11-01" }] }),
        patient("yarım-eski", { treatments: [{ name: "Kanal", status: "Devam Ediyor", since: "2026-10-01" }] }),
      ],
      today,
    );
    expect(list.map((e) => e.id)).toEqual(["yarım-eski", "yarım-yeni", "onay", "kontrol", "plan"]);
  });

  it("shows a patient once, with every treatment of the most urgent reason", () => {
    const list = recallList(
      [
        patient("a", {
          controlPeriod: "3 Ay",
          treatments: [
            { name: "Dolgu", status: "Planlandı", since: "2026-02-01" },
            { name: "Kron", status: "Onaylandı", since: "2026-06-01" },
            { name: "Köprü", status: "Onaylandı", since: "2026-05-01" },
            { name: "Kron", status: "Onaylandı", since: "2026-06-01" },
          ],
        }),
      ],
      today,
    );
    expect(list).toMatchObject([{ reason: "approved", treatments: ["Kron", "Köprü"], since: "2026-05-01" }]);
  });

  it("waits a week after the plan or the last visit", () => {
    const treatments = [{ name: "Kanal", status: "Devam Ediyor" as const, since: "2026-10-01" }];
    const list = recallList(
      [patient("dün geldi", { treatments, lastVisit: "2026-12-23" }), patient("bir hafta oldu", { treatments, lastVisit: "2026-12-17" })],
      today,
    );
    expect(list).toMatchObject([{ id: "bir hafta oldu", since: "2026-12-17" }]);
  });

  it("moves patients called in the last week below everyone still to be called", () => {
    const waiting = { treatments: [{ name: "Kanal", status: "Devam Ediyor" as const, since: "2026-10-01" }] };
    const call = (date: string) => ({ date, by: "Ayşe", undoable: false });
    const list = recallList(
      [
        patient("dün-arandı", { ...waiting, lastCall: call("2026-12-23") }),
        patient("eski-arama", { ...waiting, lastCall: call("2026-12-17") }),
        patient("plan", { treatments: [{ name: "İmplant", status: "Planlandı", since: "2026-11-01" }] }),
      ],
      today,
    );
    expect(list.map((e) => e.id)).toEqual(["eski-arama", "plan", "dün-arandı"]);
  });
});
