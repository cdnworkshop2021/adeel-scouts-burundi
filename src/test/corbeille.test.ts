import { describe, expect, it } from "vitest";
import { joursRestants } from "@/lib/corbeille";

describe("corbeille 30 jours", () => {
  const now = new Date("2026-11-06T12:00:00Z");
  it("un élément supprimé aujourd'hui garde 30 jours", () => {
    expect(joursRestants("2026-11-06T12:00:00Z", now)).toBe(30);
  });
  it("après 10 jours il reste 20 jours", () => {
    expect(joursRestants("2026-10-27T12:00:00Z", now)).toBe(20);
  });
  it("au-delà de 30 jours il reste 0 jour", () => {
    expect(joursRestants("2026-09-01T12:00:00Z", now)).toBe(0);
  });
});
