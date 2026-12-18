import { describe, expect, it } from "vitest";
import { authErrorRedirect, internalPathOrNull, sameOriginPathOrNull } from "../safe-return-path";

const ORIGIN = "https://aquatechia.test";

describe("internalPathOrNull (A5)", () => {
  it.each(["/", "/ia", "/ambiental/herramientas/irca?x=1#r", "/a/b/c"])("admite %j", (v) => {
    expect(internalPathOrNull(v)).toBe(v);
  });

  it.each([
    "//evil.example",
    "//evil.example/ruta",
    "/\\evil.example",
    "/\\/evil.example",
    "/a\\b",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r//evil.example",
    "/\u0000/x",
    "https://evil.example",
    "http://evil.example",
    "javascript:alert(1)",
    "data:text/html,<script>1</script>",
    "evil.example",
    "",
    "/" + "a".repeat(3000),
  ])("rechaza %j", (v) => {
    expect(internalPathOrNull(v)).toBeNull();
  });

  it("rechaza lo que no es texto", () => {
    expect(internalPathOrNull(null)).toBeNull();
    expect(internalPathOrNull(undefined)).toBeNull();
    expect(internalPathOrNull(["/x"])).toBeNull();
    expect(internalPathOrNull({ toString: () => "/x" })).toBeNull();
  });
});

describe("sameOriginPathOrNull (A5)", () => {
  it("reduce una URL absoluta del mismo origen (lo que AuthModal guardaba) a su ruta", () => {
    expect(sameOriginPathOrNull(`${ORIGIN}/ia/blog/x?q=1#t`, ORIGIN)).toBe("/ia/blog/x?q=1#t");
  });

  it("no admite otro origen, ni uno parecido, ni credenciales en la URL", () => {
    expect(sameOriginPathOrNull("https://evil.example/ia", ORIGIN)).toBeNull();
    expect(sameOriginPathOrNull("https://aquatechia.test.evil.example/ia", ORIGIN)).toBeNull();
    expect(sameOriginPathOrNull("https://aquatechia.test@evil.example/ia", ORIGIN)).toBeNull();
    expect(sameOriginPathOrNull("http://aquatechia.test/ia", ORIGIN)).toBeNull();
    expect(sameOriginPathOrNull("https://aquatechia.test/\t/x", ORIGIN)).toBeNull();
  });
});

describe("authErrorRedirect (A5)", () => {
  const redirect = (callbackUrl: unknown, storedUrl: unknown, error: string | null = "OAuthCallback") =>
    authErrorRedirect({ callbackUrl, storedUrl, error, origin: ORIGIN });

  it("vuelve a la ruta del parámetro y añade auth_error", () => {
    expect(redirect("/ia/blog/x", null)).toBe("/ia/blog/x?auth_error=OAuthCallback");
    expect(redirect("/ia?tab=2", null)).toBe("/ia?tab=2&auth_error=OAuthCallback");
  });

  it("con callbackUrl «/» o vacío usa lo guardado, ya reducido a una ruta (incluida una URL absoluta antigua del mismo origen)", () => {
    expect(redirect("/", "/ambiental/herramientas")).toBe("/ambiental/herramientas?auth_error=OAuthCallback");
    expect(redirect("", `${ORIGIN}/ia/x#sec`)).toBe("/ia/x?auth_error=OAuthCallback#sec");
  });

  it.each(["//evil.example", "/\\evil.example", "https://evil.example/x", "javascript:alert(1)", "/\t/evil.example"])(
    "callbackUrl malicioso %j no sale del sitio: vuelve a «/»",
    (evil) => {
      expect(redirect(evil, null)).toBe("/?auth_error=OAuthCallback");
    },
  );

  it.each(["//evil.example", "/\\evil.example", "https://evil.example/x", "javascript:alert(1)", "/\n/evil.example"])(
    "auth_return_url malicioso en el almacenamiento %j se ignora",
    (evil) => {
      expect(redirect("/", evil)).toBe("/?auth_error=OAuthCallback");
      expect(redirect("//otro.example", evil)).toBe("/?auth_error=OAuthCallback");
    },
  );

  it("un callbackUrl malicioso con un retorno guardado legítimo usa el guardado", () => {
    expect(redirect("//evil.example", "/ia/x")).toBe("/ia/x?auth_error=OAuthCallback");
  });

  it("el código de error se codifica y su ausencia queda como «unknown»", () => {
    expect(redirect("/", null, "a&b=c")).toBe("/?auth_error=a%26b%3Dc");
    expect(redirect("/", null, null)).toBe("/?auth_error=unknown");
  });
});
