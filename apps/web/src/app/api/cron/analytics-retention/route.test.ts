import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    toolAnalytics: { count: vi.fn(), findFirst: vi.fn(), deleteMany: vi.fn() },
    systemLog: { create: vi.fn() },
  },
}));
vi.mock("@ia-next/database", () => ({ prisma: prismaMock }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

import { GET } from "./route";

const call = (auth?: string) =>
  GET(new NextRequest("http://localhost/api/cron/analytics-retention", { headers: auth ? { authorization: auth } : {} }));

describe("/api/cron/analytics-retention (ING-B6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "info").mockImplementation(() => {});
    prismaMock.toolAnalytics.count.mockImplementation(async (args?: { where?: unknown }) => (args?.where ? 3 : 10));
    prismaMock.toolAnalytics.findFirst.mockResolvedValue({ createdAt: new Date("2025-06-01T00:00:00.000Z") });
    prismaMock.toolAnalytics.deleteMany.mockResolvedValue({ count: 3 });
    prismaMock.systemLog.create.mockResolvedValue({});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sin CRON_SECRET responde 503 y no toca la base", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const res = await call("Bearer algo");
    expect(res.status).toBe(503);
    expect(prismaMock.toolAnalytics.count).not.toHaveBeenCalled();
  });

  it("sin cabecera o con secreto equivocado responde 401", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer otro")).status).toBe(401);
    expect(prismaMock.toolAnalytics.count).not.toHaveBeenCalled();
  });

  it("por defecto es modo informe: cuenta y no borra", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    vi.stubEnv("ANALYTICS_RETENTION_MODE", "");
    const res = await call("Bearer secreto-de-prueba");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ mode: "report", total: 10, expired: 3, deleted: 0 });
    expect(prismaMock.toolAnalytics.deleteMany).not.toHaveBeenCalled();
  });

  it("con ANALYTICS_RETENTION_MODE=delete borra lo vencido", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    vi.stubEnv("ANALYTICS_RETENTION_MODE", "delete");
    const res = await call("Bearer secreto-de-prueba");
    expect(await res.json()).toMatchObject({ mode: "delete", deleted: 3 });
    expect(prismaMock.toolAnalytics.deleteMany).toHaveBeenCalledTimes(1);
  });

  it("cada ejecución deja una fila en system_logs con modo y contadores, sin datos personales", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    vi.stubEnv("ANALYTICS_RETENTION_MODE", "");
    await call("Bearer secreto-de-prueba");
    expect(prismaMock.systemLog.create).toHaveBeenCalledTimes(1);
    const { data } = prismaMock.systemLog.create.mock.calls[0][0];
    expect(data).toMatchObject({ level: "INFO", message: "analytics-retention", endpoint: "/api/cron/analytics-retention" });
    expect(data.context).toMatchObject({ mode: "report", total: 10, expired: 3, deleted: 0 });
    expect(data.context.at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(data.userId).toBeUndefined();
    expect(data.ipAddress).toBeUndefined();
  });

  it("si escribir la fila falla, la ejecución sigue dando 200", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    prismaMock.systemLog.create.mockRejectedValue(new Error("db"));
    expect((await call("Bearer secreto-de-prueba")).status).toBe(200);
  });

  it("sin secreto o con secreto equivocado no escribe nada", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    await call();
    await call("Bearer otro");
    expect(prismaMock.systemLog.create).not.toHaveBeenCalled();
  });

  it("un fallo de la base deja una fila ERROR solo con el nombre del error", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    prismaMock.toolAnalytics.count.mockRejectedValue(new TypeError("postgres://secreto"));
    await call("Bearer secreto-de-prueba");
    const { data } = prismaMock.systemLog.create.mock.calls[0][0];
    expect(data.level).toBe("ERROR");
    expect(JSON.stringify(data)).not.toContain("postgres");
    expect(data.context).toMatchObject({ failed: true, error: "TypeError" });
  });

  it("un fallo de la base da 500 neutro, sin detalles", async () => {
    vi.stubEnv("CRON_SECRET", "secreto-de-prueba");
    prismaMock.toolAnalytics.count.mockRejectedValue(new Error("connection string postgres://secreto"));
    const res = await call("Bearer secreto-de-prueba");
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("postgres");
  });
});
