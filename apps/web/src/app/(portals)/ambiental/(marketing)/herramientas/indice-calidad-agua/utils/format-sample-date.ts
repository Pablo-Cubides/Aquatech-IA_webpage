import { formatCalendarDate } from "@/lib/dates/calendar-date";
import type { WaterSample } from "../types";

const DMY: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };

/** Fecha de la muestra para mostrarla en pantalla y PDF: dd/mm/aaaa (es-CO), nunca el formato de EE. UU. */
export function formatSampleDate(sample: Pick<WaterSample, "sampleDate" | "date">): string {
  if (sample.sampleDate) return formatCalendarDate(sample.sampleDate, "es-CO", DMY) || sample.sampleDate;
  if (sample.date) return new Intl.DateTimeFormat("es-CO", DMY).format(sample.date);
  return "N/A";
}
