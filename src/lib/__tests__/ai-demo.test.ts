import { describe, expect, it } from "vitest";
import { DEMO_REPLY, QUICK_TASKS, SAMPLE_CONVERSATIONS, startConversation } from "../ai-demo";

describe("AI Destek demo", () => {
  it("opens an existing sample conversation from every quick task", () => {
    const ids = SAMPLE_CONVERSATIONS.map((c) => c.id);
    for (const { target } of QUICK_TASKS) if ("conversationId" in target) expect(ids).toContain(target.conversationId);
  });

  it("answers the user's own question with the demo notice and shortens the title", () => {
    const text = "Bu hastanın geçen ay yapılan bütün tedavilerini tarih sırasıyla listeler misin?";
    const created = startConversation("1", text, "HS-1");
    expect(created.title.length).toBeLessThanOrEqual(41);
    expect(created.messages).toEqual([{ role: "user", text }, DEMO_REPLY]);
  });
});
