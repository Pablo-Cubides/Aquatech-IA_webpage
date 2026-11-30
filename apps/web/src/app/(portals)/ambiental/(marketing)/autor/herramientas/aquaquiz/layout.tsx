import type { Metadata } from "next";
import "@/components/autor-tools/aquaquiz/projection.css";
import "@/components/autor-tools/aquaquiz/theme.css";

export const metadata: Metadata = {
  title: { default: "AquaQuiz | Aquatech", template: "%s | AquaQuiz" },
  description: "Preguntas en vivo y asistencia de clase con AquaQuiz.",
  robots: { index: false, follow: false },
};
export default function AquaQuizLayout({ children }: { children: React.ReactNode }) {
  return <div className="aquaquiz-theme" data-portal="ambiental">{children}</div>;
}
