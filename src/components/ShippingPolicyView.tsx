import React from "react";
import { useApp } from "../context";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";

export const ShippingPolicyView: React.FC = () => {
  const { setView } = useApp();
  const location = useLocation();
  useSeoMeta({
    title: "Trocas e devoluções",
    description: "Veja as regras de envio, troca e devolução da VOID Shop.",
    canonicalPath: location.pathname,
    type: "website",
  });
  return (
    <div className="min-h-screen bg-white text-slate-900 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 space-y-6">
        <button
          onClick={() => { setView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
        <h1 className="text-3xl font-black">Políticas de Envio</h1>
        <p className="text-sm text-slate-700 leading-relaxed">
          Página base para regras de frete, prazos, áreas atendidas, transportadoras e rastreio.
        </p>
        <section className="border border-slate-200 rounded-xl p-5 space-y-3 text-sm text-slate-700">
          <p><strong>Prazo de postagem:</strong> [Edite aqui]</p>
          <p><strong>Prazos de entrega:</strong> [Edite aqui]</p>
          <p><strong>Frete grátis:</strong> [Edite aqui]</p>
          <p><strong>Rastreio:</strong> [Edite aqui]</p>
          <p><strong>Regiões atendidas:</strong> [Edite aqui]</p>
        </section>
      </div>
    </div>
  );
};
