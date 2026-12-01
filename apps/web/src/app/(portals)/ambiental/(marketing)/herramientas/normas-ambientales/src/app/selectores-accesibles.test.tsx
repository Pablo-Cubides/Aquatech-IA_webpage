import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "./PageComponent";
import ExplorarPage from "./explorar/PageComponent";

const navigation = vi.hoisted(() => ({ query: "dominio=agua&pais=colombia&sector=recreacion-contacto-secundario", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.query),
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => "/ambiental/herramientas/normas-ambientales/explorar",
}));
vi.mock("@/components/seo/StructuredData", () => ({ WebPageStructuredData: () => null }));
const response = (body: unknown) => ({ ok: true, json: async () => body });
beforeEach(() => {
  navigation.query = "dominio=agua&pais=colombia&sector=recreacion-contacto-secundario";
  navigation.push.mockReset();
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost");
    if (url.pathname.endsWith("/paises")) return response({ countries: [{ code: "colombia", name: "Colombia" }, { code: "chile", name: "Chile" }] });
    if (url.pathname.endsWith("/sectores")) return response({ sectors: [{ id: "agua-potable", label: "Agua potable" }, { id: "recreacion-contacto-secundario", label: "Recreación secundaria" }] });
    return response({ records: [] });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Selectores de NormaGlobal", () => {
  it("permite escoger país por teclado desde la portada y conserva el enlace de sector", async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    const domain = screen.getByRole("button", { name: /calidad del agua/i });
    domain.focus();
    await user.keyboard("{Enter}");
    const country = await screen.findByRole("combobox", { name: "País" });
    await waitFor(() => expect(screen.getByRole("option", { name: /colombia/i })).toBeTruthy());
    country.focus();
    expect(document.activeElement).toBe(country);
    await user.selectOptions(country, "colombia");
    await waitFor(() => expect((country as HTMLSelectElement).value).toBe("colombia"));
    const sector = await screen.findByRole("link", { name: /agua potable/i });
    expect(sector.getAttribute("href")).toContain("pais=colombia&sector=agua-potable");
  });

  it("anuncia errores al cargar países", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false })));
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole("button", { name: /calidad del agua/i }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/no se pudieron cargar los países/i);
  });

  it("expone país y sector actuales y permite cambiar sector en el explorador", async () => {
    const user = userEvent.setup();
    render(<ExplorarPage />);
    const country = await screen.findByRole("combobox", { name: "País" });
    const sector = await screen.findByRole("combobox", { name: "Sector" });
    await waitFor(() => expect((sector as HTMLSelectElement).value).toBe("recreacion-contacto-secundario"));
    expect((country as HTMLSelectElement).value).toBe("colombia");
    sector.focus();
    expect(document.activeElement).toBe(sector);
    await user.selectOptions(sector, "agua-potable");
    await waitFor(() => expect((sector as HTMLSelectElement).value).toBe("agua-potable"));
  });

  it("anuncia y conserva un sector inexistente sin sustituirlo", async () => {
    navigation.query = "dominio=agua&pais=colombia&sector=inexistente";
    render(<ExplorarPage />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/sector no encontrado: inexistente/i);
    const sector = screen.getByRole("combobox", { name: "Sector" });
    expect((sector as HTMLSelectElement).value).toBe("inexistente");
    expect(sector.getAttribute("aria-invalid")).toBe("true");
    expect(sector.getAttribute("aria-describedby")).toBe(alert.id);
  });
});
