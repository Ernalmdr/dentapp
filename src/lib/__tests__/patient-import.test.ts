import { describe, expect, it } from "vitest";
import { checkRows, findHeadingRow, guessMapping, mappingProblem, parseDate, parsePhone, readRow } from "../patient-import";

const TODAY = "2026-12-27";

describe("guessMapping", () => {
  it("knows the headings of other programs, whatever their case and Turkish letters", () => {
    expect(guessMapping(["DOSYA NO", "ADI", "SOYADI", "T.C. KİMLİK NO", "Doğum Tarihi", "CINSIYET", "Cep Tel.", "İlçe", "Bakiye"])).toEqual([
      "specialCode1", "firstName", "lastName", "tcNo", "birthDate", "gender", "phone", "district", null,
    ]);
  });
  it("reads a lone name column as the whole name", () => {
    expect(guessMapping(["Hasta Adı", "Telefon"])).toEqual(["fullName", "phone"]);
  });
  it("gives a field to one column only", () => {
    expect(guessMapping(["Ad Soyad", "Telefon", "GSM"])).toEqual(["fullName", "phone", null]);
  });
  it("asks for the name columns", () => {
    expect(mappingProblem(["firstName", "phone"])).not.toBeNull();
    expect(mappingProblem(["firstName", "lastName"])).toBeNull();
    expect(mappingProblem(["fullName"])).toBeNull();
  });
});

describe("findHeadingRow", () => {
  it("skips the title rows of a report", () => {
    expect(findHeadingRow([["Gülüş Kliniği"], [""], ["Ad", "Soyad", "Telefon"], ["Ali", "Kaya", "0532 111 22 33"]])).toBe(2);
  });
  it("finds none when the file starts with a patient", () => {
    expect(findHeadingRow([["Ali", "Kaya", "0532 111 22 33"]])).toBeNull();
  });
});

describe("parseDate", () => {
  it.each([
    ["05.12.1984", "1984-12-05"],
    ["5/2/1984", "1984-02-05"],
    ["05-12-84", "1984-12-05"],
    ["05.12.09", "2009-12-05"],
    ["05.12.1984 00:00:00", "1984-12-05"],
    ["1984-12-05T00:00:00", "1984-12-05"],
    ["31021", "1984-12-05"],
  ])("reads %s", (text, iso) => expect(parseDate(text, TODAY)).toBe(iso));

  it.each(["31.02.1984", "12/31/1984", "01.01.1850", "28.12.2026", "1984", "yok", ""])("refuses %j", (text) => {
    expect(parseDate(text, TODAY)).toBeNull();
  });
});

describe("parsePhone", () => {
  it.each([
    ["0532 123 45 67", "+905321234567"],
    ["5321234567", "+905321234567"],
    ["+90 (532) 123-45-67", "+905321234567"],
    ["0090 532 123 45 67", "+905321234567"],
    ["0212 555 11 22", "+902125551122"],
    ["+49 151 23456789", "+4915123456789"],
    ["555 11 22", "5551122"],
  ])("reads %s", (text, phone) => expect(parsePhone(text)).toBe(phone));
  it("refuses what is not a number", () => {
    expect(parsePhone("yok")).toBeNull();
    expect(parsePhone("1234")).toBeNull();
  });
});

describe("readRow", () => {
  it("splits a full name and two phones in one cell", () => {
    const { patient, notes } = readRow(["Ayşe Nur Yılmaz", "0532 123 45 67 / 0212 555 11 22", "K", "a rh +"], ["fullName", "phone", "gender", "bloodGroup"], TODAY);
    expect(patient).toMatchObject({
      firstName: "Ayşe Nur", lastName: "Yılmaz", phone: "+905321234567", secondPhone: "+902125551122", gender: "Kadın", bloodGroup: "A Rh(+)", birthDate: null,
    });
    expect(notes).toEqual([]);
  });
  it("leaves out what it cannot read and says so", () => {
    const { patient, notes } = readRow(["Ali", "Kaya", "123", "31.02.1984", "ali@"], ["firstName", "lastName", "tcNo", "birthDate", "email"], TODAY);
    expect(patient).toMatchObject({ tcNo: null, birthDate: null, email: null });
    expect(notes).toHaveLength(3);
    expect(notes[0]).toContain('"123"');
  });
  it("needs a first and a last name", () => {
    expect(readRow(["Ali"], ["fullName"], TODAY).patient).toBeNull();
    expect(readRow(["", "Kaya"], ["firstName", "lastName"], TODAY).patient).toBeNull();
  });
  it("shortens a value the card cannot hold", () => {
    const { patient, notes } = readRow(["Ali", "Kaya", "x".repeat(600)], ["firstName", "lastName", "address"], TODAY);
    expect(patient?.address).toHaveLength(500);
    expect(notes).toHaveLength(1);
  });
  it("drops the mark our own report puts before a formula sign", () => {
    expect(readRow(["Ali", "Kaya", "'+49 151 23456789"], ["firstName", "lastName", "phone"], TODAY).patient?.phone).toBe("+4915123456789");
  });
});

describe("passport numbers", () => {
  it("reads one from its own column or from the T.C. column", () => {
    expect(readRow(["Anna Berg", "", "c01 x00t47"], ["fullName", "tcNo", "passportNo"], TODAY).patient).toMatchObject({ tcNo: null, passportNo: "C01X00T47" });
    expect(readRow(["Anna Berg", "C01X00T47"], ["fullName", "tcNo"], TODAY)).toMatchObject({ patient: { tcNo: null, passportNo: "C01X00T47" }, notes: [] });
  });
  it("finds a registered patient by it", () => {
    const existing = [{ firstName: "Anna", lastName: "Berg-Kaya", passportNo: "C01X00T47" }];
    expect(checkRows([["Anna Berg", "C01X00T47"]], 2, ["fullName", "passportNo"], existing, TODAY)[0].state).toBe("duplicate");
  });
});

describe("checkRows", () => {
  const mapping = ["fullName", "tcNo", "birthDate", "phone"] as const;
  const states = (rows: string[][], existing: Parameters<typeof checkRows>[3] = []) => checkRows(rows, 2, [...mapping], existing, TODAY).map((r) => r.state);

  it("skips a patient who is already registered, by T.C. number or by name and birth date or phone", () => {
    const existing = [
      { firstName: "Ali", lastName: "Kaya", tcNo: "10000000146", birthDate: "1984-12-05", phone: "+90 532 111 22 33" },
      { firstName: "Işıl", lastName: "Çınar", phone: "0533 111 22 33" },
    ];
    expect(states([
      ["Ali Kaya", "10000000146", "", ""],
      ["ALİ KAYA", "", "05.12.1984", ""],
      ["IŞIL ÇINAR", "", "", "5331112233"],
      ["Işıl Çınar", "", "", "5339998877"],
      ["Ali Kaya", "", "01.01.2010", "0532 111 22 33"],
    ], existing)).toEqual(["duplicate", "duplicate", "duplicate", "ready", "ready"]);
  });
  it("finds the same patient twice in the file and names the row", () => {
    const rows = checkRows([["Can Er", "", "", "5321112233"], ["Can Er", "", "", "0532 111 22 33"]], 2, [...mapping], [], TODAY);
    expect(rows[1]).toMatchObject({ line: 3, state: "duplicate", notes: ["2. satırdaki hastayla aynı."] });
  });
  it("brings in a namesake with nothing in common to compare, but says so", () => {
    const rows = checkRows([["Can Er", "10000000146", "", ""], ["Can Er", "", "", ""]], 2, [...mapping], [{ firstName: "Can", lastName: "Er" }], TODAY);
    expect(rows.map((r) => r.state)).toEqual(["warning", "duplicate"]);
    expect(rows[0].notes).toEqual(["Kliniğinizde aynı adlı bir hasta var, aynı kişi olabilir."]);
  });
  it("treats two bare names as the same patient", () => {
    expect(states([["Can Er", "", "", ""], ["Can Er", "", "", ""]])).toEqual(["ready", "duplicate"]);
  });
  it("ignores empty rows but keeps the numbering", () => {
    expect(checkRows([["", "", "", ""], ["Can Er", "", "", ""]], 2, [...mapping], [], TODAY).map((r) => r.line)).toEqual([3]);
  });
});
