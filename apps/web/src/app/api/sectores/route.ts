import fs from "fs";
import { STATIC_DATA_CACHE, proxyJson } from "@/lib/security/public-proxy";
import { VALID_DOMAINS, isValidDomain, resolveCountryFile } from "@/lib/norms-data";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const dominio = url.searchParams.get("dominio");
  const pais = url.searchParams.get("pais");

  if (!dominio || !pais) {
    return Response.json(
      { error: "Parámetros requeridos: dominio, pais" },
      { status: 400 },
    );
  }

  if (!isValidDomain(dominio)) {
    return Response.json(
      { error: `Dominio inválido. Opciones: ${VALID_DOMAINS.join(", ")}` },
      { status: 400 },
    );
  }

  try {
    // A5: el país se valida como slug y debe ser uno de los archivos de la carpeta del dominio.
    const country = resolveCountryFile(dominio, pais);
    if (!country.ok) {
      return Response.json({ error: country.error }, { status: country.status });
    }
    const countryFile = country.file;

    const content = fs.readFileSync(countryFile, "utf-8");
    const data = JSON.parse(content);

    // Return empty array if no sectors exist (e.g., calidad-aire, residuos-solidos)
    const sectors = Object.keys(data.sectors || {}).map((sectorKey) => ({
      id: sectorKey.replace(/_/g, "-").toLowerCase(),
      label:
        data.sectors[sectorKey].name ||
        sectorKey.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
    }));

    return proxyJson(
      {
        success: true,
        dominio,
        pais,
        sectors,
        total: sectors.length,
      },
      STATIC_DATA_CACHE,
    );
  } catch (error) {
    console.error("Error reading sectors:", error);
    return Response.json({ error: "Error al leer sectores" }, { status: 500 });
  }
}
