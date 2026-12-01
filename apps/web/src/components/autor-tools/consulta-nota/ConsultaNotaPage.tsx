import "./styles.css";
import Link from "next/link";
import { ToolWordmark } from "@/components/autor-tools/ToolWordmark";
import { getServerSession } from "next-auth";
import { isAdminInDatabase } from "@/lib/security/admin-session";
import { authOptions } from "@/lib/auth";
import GradeReportLookup from "./GradeReportLookup";
import GradeReportUpload from "./GradeReportUpload";
export default async function ConsultaNotaPage({ portal }: { portal: "ia" | "ambiental" }) {
  const session = await getServerSession(authOptions);
  // SEC-004: el rol se comprueba en la base de datos, no en el JWT.
  const isAdmin = await isAdminInDatabase(session?.user?.id);
  return (
    <main data-portal={portal} className="grade-tool min-h-screen bg-[color:var(--grade-bg)] px-4 py-10 text-[color:var(--grade-text)] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href={`/${portal}/autor`}
          className="text-sm text-[color:var(--grade-accent)] hover:underline"
        >
          Aquatech / Herramientas
        </Link>
        <ToolWordmark name="Consulta Nota" className="mt-8 text-[color:var(--grade-text)]" />
        <header className="mb-8 mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--grade-accent)]">
            Consulta académica
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Tus calificaciones y sus motivos
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[color:var(--grade-secondary)]">
            Ingresa tu código para consultar las notas por actividad. El icono
            de detalle explica cada calificación.
          </p>
        </header>
        <GradeReportLookup />
        {isAdmin ? <GradeReportUpload /> : null}
      </div>
    </main>
  );
}
