import type { Metadata } from "next";
import { AquaQuizDashboard } from "@/components/autor-tools/aquaquiz/teacher";

export const metadata: Metadata = {
  title: "AquaQuiz | Aquatech",
  description: "Preguntas en vivo, participación y asistencia para tus clases.",
  robots: { index: false, follow: false },
};

export default function AquaQuizPage() {
  return <AquaQuizDashboard />;
}
