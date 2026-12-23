import { describe, expect, it } from "vitest";
import { invitationIdOf, invitationPath, invitationStatus } from "../team";

describe("invitationStatus", () => {
  const now = new Date("2026-12-22T10:00:00Z");
  const later = new Date("2026-12-23T10:00:00Z");
  const earlier = new Date("2026-12-21T10:00:00Z");
  it("tells pending, expired, accepted and cancelled invitations apart", () => {
    expect(invitationStatus("pending", later, now)).toBe("pending");
    expect(invitationStatus("pending", earlier, now)).toBe("expired");
    expect(invitationStatus("accepted", earlier, now)).toBe("accepted");
    expect(invitationStatus("canceled", later, now)).toBe("cancelled");
  });
});

describe("invitationIdOf", () => {
  it("finds the id only in invitation links", () => {
    expect(invitationIdOf(invitationPath("abc-123_X"))).toBe("abc-123_X");
    expect(invitationIdOf("/davet/abc/extra")).toBeUndefined();
    expect(invitationIdOf("/hastalar")).toBeUndefined();
  });
});
