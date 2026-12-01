import "@/components/autor-tools/ruleta-academica/styles.css";

export const metadata = { title: "Ruleta Académica", description: "Herramienta educativa de ruleta académica" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="ruleta-theme" data-portal="ambiental">{children}</div>;
}
