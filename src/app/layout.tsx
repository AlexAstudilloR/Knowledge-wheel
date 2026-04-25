import type { Metadata } from "next";
import NavBar from "@/components/NavBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "KnowledgeWheel - Evaluación de Estudiantes",
  description: "Herramienta para evaluar estudiantes con gráficos radar",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-gray-100">
        <NavBar />
        {children}
      </body>
    </html>
  );
}
