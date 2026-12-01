import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CountryStandards, Country } from "@/lib/types";
import { DOMINIOS } from "./constants";
import { getFlagEmoji } from "./constants";
import { API_BASE, ROUTE_BASE } from "./api";

type AnyRecord = Record<string, unknown>;

// Lightweight debounced search hook
export function useDebouncedSearch(initialValue: string, delay = 300) {
  const [value, setValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(initialValue);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return { value, debouncedValue, setValue };
}

// Core hook used by the explorar page
export function useExplorarState() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Selections
  const [selectedDomain, setSelectedDomain] = useState(() => (searchParams.get("dominio") || "agua").toLowerCase());
  const [selectedCountry, setSelectedCountry] = useState(() => (searchParams.get("pais") || "").toLowerCase().replace(/\s+/g, "-"));
  const [selectedSector, setSelectedSector] = useState(() => (searchParams.get("sector") || "").toLowerCase().replace(/_/g, "-").replace(/\s+/g, "-"));

  // Data containers
  const [availableCountries, setAvailableCountries] = useState<Country[]>([]);
  type SectorItem = { id: string; label: string };
  const [availableSectors, setAvailableSectors] = useState<SectorItem[] | null>(
    null,
  );
  const [data, setData] = useState<CountryStandards | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastFetchUrl, setLastFetchUrl] = useState<string>("");

  const {
    value: searchQuery,
    debouncedValue: debouncedSearchQuery,
    setValue: setSearchQuery,
  } = useDebouncedSearch("", 300);

  // Helper: fetch using API_BASE
  const fetchWithFallback = useCallback(async (path: string) => {
    try {
      const res = await fetch(`${API_BASE}${path}`);
      return res;
    } catch (err) {
      console.error("Fetch error:", err);
      throw err;
    }
  }, []);

  // Fetch countries for selected domain
  useEffect(() => {
    let cancelled = false;
    async function fetchCountries() {
      try {
        const res = await fetchWithFallback(
          `/paises?dominio=${selectedDomain}`,
        );
        if (!res || !res.ok) throw new Error("No se pudieron cargar países");
        const payload = (await res.json()) as {
          countries?: Array<{ code?: string; name?: string }>;
        };
        const countries = (payload.countries || []).map((c) => {
          const code = String(c.code ?? "");
          const name = String(c.name ?? "");
          return {
            code,
            name,
            flag: getFlagEmoji(code, name) || "🏳️",
          } as Country;
        });
        if (!cancelled) setAvailableCountries(countries);
      } catch (e) {
        if (cancelled) return;
        console.error("[explorar] fetchCountries ERROR", e);
        setAvailableCountries([]);
      }
    }

    fetchCountries();
    return () => { cancelled = true; };
  }, [selectedDomain, fetchWithFallback]);

  // Fetch sectors for selected country + domain
  useEffect(() => {
    if (!selectedCountry) {
      setAvailableSectors(null);
      setSelectedSector("");
      return;
    }

    let cancelled = false;
    async function fetchSectors() {
      try {
        const res = await fetchWithFallback(
          `/sectores?dominio=${selectedDomain}&pais=${selectedCountry}`,
        );
        if (!res || !res.ok) throw new Error("No se pudieron cargar sectores");
        const payload = await res.json();
        const sectors = Array.isArray(payload.sectors) ? payload.sectors : [];

        // Normalize into { id, label } objects — accept legacy string arrays or new object arrays
        const normalizedSectors = sectors
          .map((s: unknown) => {
            if (typeof s === "string") {
              const raw = String(s);
              const id = raw
                .replace(/_/g, "-")
                .replace(/\s+/g, "-")
                .toLowerCase();
              const label = raw
                .replace(/_/g, " ")
                .replace(/-/g, " ")
                .replace(/\s+/g, " ")
                .trim();
              return { id, label } as SectorItem;
            }
            if (s && typeof s === "object") {
              const obj = s as Record<string, unknown>;
              const idRaw = String(obj.id ?? obj.slug ?? obj.key ?? "");
              const id = idRaw
                ? idRaw.replace(/_/g, "-").replace(/\s+/g, "-").toLowerCase()
                : "";
              const label = String(
                (obj.label ?? obj.name ?? obj.title ?? idRaw) || "",
              )
                .replace(/_/g, " ")
                .replace(/-/g, " ");
              return { id, label } as SectorItem;
            }
            return null;
          })
          .filter(Boolean) as SectorItem[];

        if (cancelled) return;
        setAvailableSectors(normalizedSectors);
        // Una petición explícita no se sustituye: si es inválida, se informa abajo.
        if (normalizedSectors.length > 0) {
          setSelectedSector((current) => current || normalizedSectors[0].id);
        }
      } catch (e) {
        if (cancelled) return;
        console.error("[explorar] fetchSectors ERROR", e);
        setAvailableSectors(null);
        setData(null);
        setError("No se pudieron cargar los sectores");
      }
    }

    fetchSectors();
    return () => { cancelled = true; };
  }, [selectedCountry, selectedDomain, fetchWithFallback]);

  // Fetch norms/data when selections change
  useEffect(() => {
    if (!selectedCountry) {
      setData(null);
      setLoading(false);
      return;
    }
    // Wait for the sector list and never display unfiltered data for an invalid sector.
    if (availableSectors === null) return;
    if (selectedSector && !availableSectors.some((s) => s.id === selectedSector)) {
      setData(null);
      setLoading(false);
      setError(`Sector no encontrado: ${selectedSector}`);
      return;
    }
    if (availableSectors.length > 0 && !selectedSector) return;

    let cancelled = false;
    async function loadCountryData() {
      setLoading(true);
      setError("");
      try {
        // Only include sector in request if:
        // 1. Sectors exist for this domain (availableSectors.length > 0)
        // 2. A sector is selected
        // 3. The selected sector exists in availableSectors
        const hasSectors = availableSectors && availableSectors.length > 0;
        const validSector =
          hasSectors &&
          selectedSector &&
          availableSectors.find((s) => s.id === selectedSector)
            ? selectedSector
            : null;

        const urlPath =
          hasSectors && validSector
            ? `/normas?pais=${selectedCountry}&dominio=${selectedDomain}&sector=${validSector}`
            : `/normas?pais=${selectedCountry}&dominio=${selectedDomain}`;
        const fullUrl = `${API_BASE}${urlPath}`;
        setLastFetchUrl(fullUrl);
        const res = await fetchWithFallback(urlPath);
        if (!res || !res.ok) {
          const errorText = await res.text();
          throw new Error(errorText || "No se pudieron cargar los datos");
        }
        const payload = await res.json();
        if (!cancelled) setData(payload as CountryStandards);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Error desconocido");
          setData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCountryData();
    return () => { cancelled = true; };
  }, [selectedCountry, selectedDomain, selectedSector, availableSectors, fetchWithFallback]);

  const currentDominio = useMemo(
    () => DOMINIOS.find((d) => d.id === selectedDomain) || DOMINIOS[0],
    [selectedDomain],
  );
  const countryInfo = useMemo(
    () =>
      availableCountries.find(
        (c) => c.code.toLowerCase() === selectedCountry.toLowerCase(),
      ),
    [availableCountries, selectedCountry],
  );
  const records = useMemo(
    () => (data?.records || data?.registros || []) as AnyRecord[],
    [data],
  );

  const filteredRecords = useMemo(() => {
    if (!debouncedSearchQuery) return records;
    const q = debouncedSearchQuery.toLowerCase();
    return records.filter((r) => {
      const param = String(r.parameter ?? r.parametro ?? "").toLowerCase();
      const limit = String(r.limit ?? r.limite ?? "").toLowerCase();
      const unit = String(r.unit ?? r.unidad ?? "").toLowerCase();
      const notesArr = (r.notes ?? r.notas ?? []) as unknown[];
      const notes = String(
        Array.isArray(notesArr) ? notesArr.map(String).join(" ") : "",
      ).toLowerCase();
      return (
        param.includes(q) ||
        limit.includes(q) ||
        unit.includes(q) ||
        notes.includes(q)
      );
    });
  }, [records, debouncedSearchQuery]);

  const sectionsToDisplay = useMemo(() => {
    const out: Record<string, AnyRecord[]> = {};
    filteredRecords.forEach((rec) => {
      const key = String(rec._sector ?? rec.categoria ?? "general");
      out[key] = out[key] || [];
      out[key].push(rec);
    });
    return out;
  }, [filteredRecords]);

  const handleDomainChange = useCallback(
    (domainId: string) => {
      setSelectedDomain(domainId);
      setSelectedCountry("");
      setSelectedSector("");
      setAvailableSectors(null);
      setData(null);
      setError("");
      const params = new URLSearchParams(searchParams.toString());
      params.set("dominio", domainId);
      params.delete("pais");
      params.delete("sector");
      router.push(`${ROUTE_BASE}/explorar?${params.toString()}`, {
        scroll: false,
      });
    },
    [searchParams, router],
  );

  const handleCountryChange = useCallback(
    (countryCode: string) => {
      setSelectedCountry(countryCode);
      setSelectedSector("");
      setAvailableSectors(null);
      setData(null);
      setError("");
      setSearchQuery("");
      const params = new URLSearchParams(searchParams.toString());
      params.set("pais", countryCode);
      params.delete("sector");
      router.push(`${ROUTE_BASE}/explorar?${params.toString()}`, {
        scroll: false,
      });
    },
    [searchParams, router, setSearchQuery],
  );

  const handleSectorChange = useCallback(
    (sector: string) => {
      setSelectedSector(sector);
      const params = new URLSearchParams(searchParams.toString());
      if (sector) params.set("sector", sector);
      else params.delete("sector");
      router.push(`${ROUTE_BASE}/explorar?${params.toString()}`, {
        scroll: false,
      });
    },
    [searchParams, router],
  );

  return {
    selectedDomain,
    selectedCountry,
    selectedSector,
    availableCountries,
    availableSectors,
    data,
    loading,
    error,
    lastFetchUrl,
    searchQuery,
    debouncedSearchQuery,
    currentDominio,
    countryInfo,
    records,
    filteredRecords,
    sectionsToDisplay,
    handleDomainChange,
    handleCountryChange,
    handleSectorChange,
    setSearchQuery,
  };
}
