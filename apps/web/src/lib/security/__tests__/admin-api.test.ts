import { beforeEach, describe, expect, it, vi } from "vitest";

const { sessionMock, prismaMock } = vi.hoisted(() => ({
  sessionMock: vi.fn(),
  prismaMock: { user: { findUnique: vi.fn() } },
}));
vi.mock("next-auth/next", () => ({ getServerSession: sessionMock }));
vi.mock("next-auth", () => ({ getServerSession: sessionMock }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@ia-next/database", () => ({ prisma: prismaMock }));

import { requireAdminApi } from "../admin-api";

describe("requireAdminApi (ING-D2)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sin sesión: 401 neutro", async () => {
    sessionMock.mockResolvedValue(null);
    const r = await requireAdminApi();
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(401);
      expect(await r.response.json()).toEqual({ error: "No autorizado" });
    }
  });

  it.each(["USER", "MODERATOR"])("el rol %s no entra: 403 sin decir qué rol hace falta", async (role) => {
    sessionMock.mockResolvedValue({ user: { id: "u1", email: "x@example.com" } });
    prismaMock.user.findUnique.mockResolvedValue({ role });
    const r = await requireAdminApi();
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(403);
      expect(JSON.stringify(await r.response.json())).not.toMatch(/admin|rol/i);
    }
  });

  it("si la base falla no entra (fallar cerrado)", async () => {
    sessionMock.mockResolvedValue({ user: { id: "u1" } });
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const r = await requireAdminApi();
    expect(r.ok).toBe(false);
  });

  it("el ADMIN de la base entra, aunque el token diga otra cosa", async () => {
    sessionMock.mockResolvedValue({ user: { id: "a1", role: "USER" } });
    prismaMock.user.findUnique.mockResolvedValue({ role: "ADMIN" });
    expect(await requireAdminApi()).toEqual({ ok: true });
  });
});
