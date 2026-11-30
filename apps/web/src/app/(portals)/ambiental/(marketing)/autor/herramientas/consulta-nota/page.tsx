import ConsultaNotaPage from "@/components/autor-tools/consulta-nota/ConsultaNotaPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Consulta tus calificaciones | Aquatech", robots: { index: false, follow: false } };

export default function Page() {
  return <ConsultaNotaPage portal="ambiental" />;
}
