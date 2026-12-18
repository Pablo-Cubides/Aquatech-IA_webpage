"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { AuthButton } from "../auth/AuthModal";

export default function HeaderAmbiental() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname() ?? "";
  // Página actual: se marca con aria-current y con subrayado (no solo con color).
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between whitespace-nowrap border-b border-solid border-blue-600/20 bg-white/80 px-10 py-3 backdrop-blur-md transition-all duration-300">
      <div className="flex items-center gap-6">
        {/* Logo y nombre */}
        <Link
          href="/ambiental"
          className="transition-transform duration-300 hover:scale-105"
        >
          <div className="flex items-center gap-2">
            <img
              src="/images/gota-aquatech.png"
              alt="Logo Gota Aquatech"
              className="h-8 w-auto object-contain"
            />
            <img
              src="/images/portal-ambiental/nombre-ambiental.png"
              alt="Aquatech IA"
              className="h-8 w-auto object-contain"
            />
          </div>
        </Link>

        {/* Selector de portales */}
        <div className="flex h-9 items-center justify-center rounded-full bg-gray-100 p-1 text-sm border border-gray-300">
          <Link
            href="/ia"
            className="px-4 py-1 font-medium text-gray-700 transition-all duration-300 hover:text-blue-600"
          >
            IA
          </Link>
          <Link
            href="/ambiental"
            aria-current="true"
            className="rounded-full bg-blue-600 px-4 py-1 font-semibold text-white transition-all duration-300"
          >
            Ambiental
          </Link>
        </div>
      </div>

      {/* Navegación desktop */}
      <div className="hidden lg:flex items-center gap-8">
        <nav aria-label="Navegación principal de Ambiental" className="flex items-center gap-6 text-sm font-medium">
          <Link
            href="/ambiental/nosotros"
            aria-current={isActive("/ambiental/nosotros") ? "page" : undefined}
            className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 ${isActive("/ambiental/nosotros") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
          >
            Nosotros
          </Link>
          <Link
            href="/ambiental/blog"
            aria-current={isActive("/ambiental/blog") ? "page" : undefined}
            className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 ${isActive("/ambiental/blog") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
          >
            Blog
          </Link>
          <Link
            href="/ambiental/herramientas"
            aria-current={isActive("/ambiental/herramientas") ? "page" : undefined}
            className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 ${isActive("/ambiental/herramientas") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
          >
            Herramientas
          </Link>
          <Link
            href="/ambiental/autor"
            aria-current={isActive("/ambiental/autor") ? "page" : undefined}
            className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 ${isActive("/ambiental/autor") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
          >
            Autor
          </Link>
          {/* <Link
            href="/ambiental/productos"
            className="text-gray-700 transition-colors duration-300 hover:text-blue-600"
          >
            Productos
          </Link> */}
        </nav>

        {/* Botón de login */}
        <div className="flex items-center gap-4">
          <AuthButton theme="light" />
        </div>
      </div>

      {/* Botón menú móvil */}
      <button
        className="lg:hidden rounded-lg p-2 text-gray-700 transition-colors duration-300 hover:bg-gray-100 hover:text-blue-600"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Abrir o cerrar menú de navegación ambiental"
        aria-expanded={isMenuOpen}
      >
        <svg
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {isMenuOpen ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          )}
        </svg>
      </button>

      {/* Menú móvil */}
      {isMenuOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-blue-600/20 lg:hidden">
          <nav aria-label="Navegación móvil de Ambiental" className="flex flex-col p-4 space-y-3">
            <Link
              href="/ambiental/nosotros"
              aria-current={isActive("/ambiental/nosotros") ? "page" : undefined}
              className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 py-2 ${isActive("/ambiental/nosotros") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
              onClick={() => setIsMenuOpen(false)}
            >
              Nosotros
            </Link>
            <Link
              href="/ambiental/blog"
              aria-current={isActive("/ambiental/blog") ? "page" : undefined}
              className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 py-2 ${isActive("/ambiental/blog") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
              onClick={() => setIsMenuOpen(false)}
            >
              Blog
            </Link>
            <Link
              href="/ambiental/herramientas"
              aria-current={isActive("/ambiental/herramientas") ? "page" : undefined}
              className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 py-2 ${isActive("/ambiental/herramientas") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
              onClick={() => setIsMenuOpen(false)}
            >
              Herramientas
            </Link>
            <Link
              href="/ambiental/autor"
              aria-current={isActive("/ambiental/autor") ? "page" : undefined}
              className={`text-gray-700 transition-colors duration-300 hover:text-blue-600 py-2 ${isActive("/ambiental/autor") ? "!text-blue-700 underline underline-offset-8 decoration-2" : ""}`}
              onClick={() => setIsMenuOpen(false)}
            >
              Autor
            </Link>
            <div className="border-t border-gray-200 mt-2 pt-4">
              <AuthButton
                theme="light"
                className="text-left text-gray-700 hover:text-[#0077B6] py-2 w-full text-sm"
              />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
