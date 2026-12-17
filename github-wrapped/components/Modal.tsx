"use client";
/**
 * Moldura do modal da rota interceptada. Client Component só para fechar:
 * router.back() volta para a tela de onde o modal abriu (o histórico do
 * navegador tem a URL /usuario/compartilhar). Esc e clique fora fecham.
 * O conteúdo (children) continua sendo Server Component.
 */
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

export function Modal({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "Escape") router.back();
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [router]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) router.back();
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-zinc-900 p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Fechar"
          className="absolute right-4 top-4 rounded-full px-2 text-xl text-zinc-400 hover:text-white"
        >
          ×
        </button>
        {children}
      </div>
    </div>
  );
}
