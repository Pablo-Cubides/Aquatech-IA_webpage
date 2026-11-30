import "@/components/autor-tools/aula-score/theme.css";

export default function AulaScoreLayout({ children }: { children: React.ReactNode }) {
  return <div className="aula-score-root min-h-screen" data-theme="light" data-portal="ambiental">{children}</div>;
}
