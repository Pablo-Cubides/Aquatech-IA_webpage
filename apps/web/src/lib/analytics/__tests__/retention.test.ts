import { describe, expect, it, vi } from "vitest";
import { retentionCutoff, retentionMode, runAnalyticsRetention, type RetentionDb } from "../retention";

const NOW = new Date("2026-12-19T10:00:00.000Z");

function fakeDb(total: number, expired: number, oldest: Date | null) {
  const db = {
    toolAnalytics: {
      count: vi.fn(async (args?: { where?: unknown }) => (args?.where ? expired : total)),
      findFirst: vi.fn(async () => (oldest ? { createdAt: oldest } : null)),
      deleteMany: vi.fn(async () => ({ count: expired })),
    },
  };
  return db satisfies RetentionDb;
}

describe("ING-B6: retención de la analítica", () => {
  it("el límite es exactamente 12 meses antes", () => {
    expect(retentionCutoff(NOW).toISOString()).toBe("2025-12-19T10:00:00.000Z");
  });

  it("solo el valor exacto «delete» activa el borrado", () => {
    expect(retentionMode(undefined)).toBe("report");
    expect(retentionMode("")).toBe("report");
    expect(retentionMode("Delete")).toBe("report");
    expect(retentionMode("true")).toBe("report");
    expect(retentionMode("delete")).toBe("delete");
  });

  it("en modo informe cuenta y NO borra", async () => {
    const db = fakeDb(500, 120, new Date("2025-01-02T00:00:00.000Z"));
    const r = await runAnalyticsRetention(db, "report", NOW);
    expect(r).toEqual({
      mode: "report", cutoff: "2025-12-19T10:00:00.000Z", total: 500, expired: 120,
      oldest: "2025-01-02T00:00:00.000Z", deleted: 0,
    });
    expect(db.toolAnalytics.deleteMany).not.toHaveBeenCalled();
  });

  it("en modo delete borra solo lo anterior al límite", async () => {
    const db = fakeDb(500, 120, new Date("2025-01-02T00:00:00.000Z"));
    const r = await runAnalyticsRetention(db, "delete", NOW);
    expect(r.deleted).toBe(120);
    expect(db.toolAnalytics.deleteMany).toHaveBeenCalledWith({ where: { createdAt: { lt: new Date("2025-12-19T10:00:00.000Z") } } });
  });

  it("sin filas vencidas no llama a borrar, ni siquiera en modo delete", async () => {
    const db = fakeDb(10, 0, null);
    const r = await runAnalyticsRetention(db, "delete", NOW);
    expect(r).toMatchObject({ expired: 0, deleted: 0, oldest: null });
    expect(db.toolAnalytics.deleteMany).not.toHaveBeenCalled();
  });
});
