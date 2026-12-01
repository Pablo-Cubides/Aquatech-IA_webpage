import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AquaQuizHost, AquaQuizJoin, AquaQuizProjection } from "./session";

const mocks = vi.hoisted(() => ({ path: "/ia/autor/herramientas/aquaquiz", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => mocks.path,
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("next-auth/react", () => ({ useSession: () => ({ data: null }) }));
vi.mock("@/components/auth/AuthModal", () => ({ AuthModal: () => null }));

const state = {
  sessionId: "s1", pin: "123456", phase: "LOBBY", stateVersion: 1,
  serverNow: "2026-01-01T00:00:00Z", questionIndex: 0, questionCount: 0,
  question: null, opensAt: null, closesAt: null, hasAnswered: false,
  myCorrect: null, myOptionIndex: null, myScore: null, myPlace: null,
  participantCount: 0, answerCount: 0, leaderboard: [],
};

describe.each(["ia", "ambiental"])('AquaQuiz en %s', (portal) => {
  const root = `/${portal}/autor/herramientas/aquaquiz`;
  beforeEach(() => { mocks.path = root; mocks.push.mockReset(); sessionStorage.clear(); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("crea enlaces de estudiante y proyección con PIN y token intactos", async () => {
    const fetchMock = vi.fn(async (url: string) => ({
      ok: true,
      json: async () => url.endsWith("/projection") ? { token: "token-de-prueba" } : { state },
    }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AquaQuizHost sessionId="s1" />);
    const projection = await screen.findByRole("link", { name: /abrir proyección/i });
    expect(projection.getAttribute("href")).toBe(`${window.location.origin}${root}/sesiones/s1/pantalla#token-de-prueba`);
    expect(screen.getByRole("link", { name: /entrada de estudiantes/i }).getAttribute("href")).toBe(`${root}/entrar?pin=123456`);
    expect(fetchMock).toHaveBeenCalledWith("/api/aquaquiz/sessions/s1/projection", expect.objectContaining({ method: "POST", credentials: "same-origin" }));
  });

  it("retiene query y envía el token de proyección solo por cabecera", async () => {
    window.history.replaceState({}, "", `${root}/sesiones/s1/pantalla?ejemplo=1#token-de-prueba`);
    const fetchMock = vi.fn(async () => ({ ok: false, json: async () => ({ error: "sin sesión de prueba" }) }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AquaQuizProjection sessionId="s1" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith("/api/aquaquiz/sessions/s1", expect.objectContaining({ headers: { "X-AquaQuiz-Projection": "token-de-prueba" }, credentials: "same-origin" }));
    expect(window.location.search).toBe("?ejemplo=1");
    expect(window.location.hash).toBe("");
    expect(sessionStorage.getItem("aquaquiz:projection:s1")).toBe("token-de-prueba");
  });

  it("mantiene el PIN y navega al juego tras entrar como invitado", async () => {
    window.history.replaceState({}, "", `${root}/entrar?pin=123456`);
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ sessionId: "s1", participant: { nickname: "Prueba" } }) }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AquaQuizJoin />);
    const pin = screen.getByLabelText("PIN de la clase") as HTMLInputElement;
    await waitFor(() => expect(pin.value).toBe("123456"));
    fireEvent.change(screen.getByLabelText("Código estudiantil"), { target: { value: "00123" } });
    fireEvent.change(screen.getByLabelText("Apodo para el juego"), { target: { value: "Prueba" } });
    fireEvent.click(screen.getByRole("button", { name: /Entrar a la sala/i }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`${root}/sesiones/s1/jugar`));
    expect(fetchMock).toHaveBeenCalledWith("/api/aquaquiz/sessions/join", expect.objectContaining({ method: "POST", body: JSON.stringify({ pin: "123456", studentCode: "00123", nickname: "Prueba", mode: "guest" }) }));
  });
});
