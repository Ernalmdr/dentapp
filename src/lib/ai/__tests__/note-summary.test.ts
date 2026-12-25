import { describe, expect, it } from "vitest";
import { checkSummary, pickNotes, worthSummarizing } from "../note-summary";

const note = (date: string, content: string) => ({ date: `${date}T09:00:00.000Z`, content });
const notes = [
  note("2026-12-10", "36 nolu dişte kanal tedavisi tamamlandı. Penisilin alerjisi var."),
  note("2026-11-02", "16 nolu dişe kompozit dolgu yapıldı. Diyabet yok."),
];

describe("checkSummary", () => {
  it("keeps supported lines with the days of their notes", () => {
    const answer = {
      lines: [
        { text: "36 nolu dişin kanal tedavisi tamamlandı, penisilin alerjisi var.", notes: [1] },
        { text: "16 nolu dişe kompozit dolgu yapıldı, diyabeti yok.", notes: [2, 2, 9] },
      ],
    };
    expect(checkSummary(answer, notes)).toEqual({
      dropped: 0,
      lines: [
        { text: answer.lines[0].text, dates: ["2026-12-10"] },
        { text: answer.lines[1].text, dates: ["2026-11-02"] },
      ],
    });
  });

  it("drops a wrong tooth, a made-up medicine, a missing source and unrelated text", () => {
    const { lines, dropped } = checkSummary(
      {
        lines: [
          { text: "37 nolu dişte kanal tedavisi tamamlandı.", notes: [1] },
          { text: "Kanal tedavisi tamamlandı, Augmentin kullanıyor.", notes: [1] },
          { text: "Kanal tedavisi tamamlandı.", notes: [] },
          { text: "Hastanın ağız hijyeni yetersiz, eğitim önerilir.", notes: [1] },
        ],
      },
      notes,
    );
    expect(dropped).toBe(4);
    expect(lines.every((l) => l.quoted)).toBe(true);
  });

  it("allows the note's date but not its digits as a tooth number", () => {
    const lines = [
      { text: "10.12.2026 tarihinde 36 nolu dişte kanal tedavisi tamamlandı.", notes: [1] },
      { text: "12 nolu dişte kanal tedavisi tamamlandı.", notes: [1] },
    ];
    expect(checkSummary({ lines }, notes)).toMatchObject({ dropped: 1 });
  });

  it("drops a turned-around statement and quotes the note instead", () => {
    const { lines, dropped } = checkSummary({ lines: [{ text: "Penisilin alerjisi yok.", notes: [1] }] }, notes);
    expect(dropped).toBe(1);
    expect(lines).toEqual([
      { text: "Penisilin alerjisi var.", dates: ["2026-12-10"], quoted: true },
      { text: "Diyabet yok.", dates: ["2026-11-02"], quoted: true },
    ]);
  });
});

describe("pickNotes", () => {
  it("sends the newest notes first, repeated ones once, and stops at the length limit", () => {
    const long = "a".repeat(7000);
    const { picked, left } = pickNotes([note("2026-01-01", `${long}1`), note("2026-03-01", "Kontrol  yapıldı"), note("2026-02-01", "kontrol yapıldı"), note("2026-01-05", `${long}2`)]);
    expect(picked.map((n) => n.date.slice(0, 10))).toEqual(["2026-03-01", "2026-01-05"]);
    expect(left).toBe(1);
  });
});

it("does not pay a model for a short history", () => {
  expect(worthSummarizing(notes)).toBe(false);
  expect(worthSummarizing([1, 2, 3].map((d) => note(`2026-01-0${d}`, "x".repeat(150))))).toBe(true);
});
