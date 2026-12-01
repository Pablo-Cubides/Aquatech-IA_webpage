import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useExplorarState } from "../hooks";

const mocks = vi.hoisted(() => ({ query: "", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(mocks.query),
  useRouter: () => ({ push: mocks.push }),
}));

const sectores: Record<string, string[]> = {
  colombia: ["agua-potable", "recreacion-contacto-secundario"],
  chile: ["bebida", "riego"],
};
const response = (body: unknown) => ({ ok: true, json: async () => body });

beforeEach(() => {
  mocks.query = "dominio=agua&pais=colombia&sector=recreacion-contacto-secundario";
  mocks.push.mockReset();
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost");
    if (url.pathname.endsWith("/paises")) return response({ countries: [{ code: "colombia", name: "Colombia" }, { code: "chile", name: "Chile" }] });
    if (url.pathname.endsWith("/sectores")) return response({ sectors: (sectores[url.searchParams.get("pais") || ""] || []).map((id) => ({ id, label: id })) });
    return response({ records: [{ parameter: url.searchParams.get("sector") || "general", limit: "dato" }] });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("explorador: sector de URL", () => {
  it("mantiene el sector pedido y muestra sus datos tras cargar opciones", async () => {
    const { result } = renderHook(() => useExplorarState());
    await waitFor(() => expect(result.current.records[0]?.parameter).toBe("recreacion-contacto-secundario"));
    expect(result.current.selectedSector).toBe("recreacion-contacto-secundario");
    expect(result.current.error).toBe("");
  });

  it("no sustituye silenciosamente un sector inexistente", async () => {
    mocks.query = "dominio=agua&pais=colombia&sector=inexistente";
    const { result } = renderHook(() => useExplorarState());
    await waitFor(() => expect(result.current.error).toMatch(/sector/i));
    expect(result.current.selectedSector).toBe("inexistente");
    expect(result.current.records).toHaveLength(0);
  });

  it("ignora una respuesta tardía del país anterior", async () => {
    let resolverChile: (value: ReturnType<typeof response>) => void = () => {};
    const chilePendiente = new Promise<ReturnType<typeof response>>((resolve) => { resolverChile = resolve; });
    const fetchMock = vi.fn(async (input: string) => {
      const url = new URL(input, "http://localhost");
      if (url.pathname.endsWith("/paises")) return response({ countries: [{ code: "colombia", name: "Colombia" }, { code: "chile", name: "Chile" }] });
      if (url.pathname.endsWith("/sectores")) {
        if (url.searchParams.get("pais") === "chile") return chilePendiente;
        return response({ sectors: sectores.colombia.map((id) => ({ id, label: id })) });
      }
      return response({ records: [{ parameter: url.searchParams.get("sector") || "general", limit: "dato" }] });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useExplorarState());
    await waitFor(() => expect(result.current.records[0]?.parameter).toBe("recreacion-contacto-secundario"));
    act(() => result.current.handleCountryChange("chile"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("pais=chile")));
    act(() => result.current.handleCountryChange("colombia"));
    await waitFor(() => expect(result.current.records[0]?.parameter).toBe("agua-potable"));
    await act(async () => { resolverChile(response({ sectors: [{ id: "bebida", label: "bebida" }] })); await chilePendiente; });
    expect(result.current.selectedCountry).toBe("colombia");
    expect(result.current.selectedSector).toBe("agua-potable");
    expect(result.current.availableSectors?.map((s) => s.id)).toContain("recreacion-contacto-secundario");
  });

  it("al cambiar país selecciona el primer sector del nuevo país, y al cambiar dominio limpia país y sector", async () => {
    const { result } = renderHook(() => useExplorarState());
    await waitFor(() => expect(result.current.records[0]?.parameter).toBe("recreacion-contacto-secundario"));
    act(() => result.current.handleCountryChange("chile"));
    await waitFor(() => expect(result.current.records[0]?.parameter).toBe("bebida"));
    expect(result.current.selectedCountry).toBe("chile");
    expect(result.current.selectedSector).toBe("bebida");
    act(() => result.current.handleDomainChange("calidad-aire"));
    await waitFor(() => expect(result.current.selectedCountry).toBe(""));
    expect(result.current.selectedSector).toBe("");
    expect(result.current.records).toHaveLength(0);
  });
});
