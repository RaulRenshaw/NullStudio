import React from "react";
import { useApp } from "../context";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";

export const RefundPolicyView: React.FC = () => {
  const { setView } = useApp();
  const location = useLocation();
  useSeoMeta({
    title: "Trocas e devoluções",
    description: "Veja as regras de reembolso e estorno da VOID Shop.",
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
        <h1 className="text-3xl font-black">Política de Estorno e Reembolso</h1>
        <p className="text-sm text-slate-700 leading-relaxed">
          Página base para critérios de estorno, devoluções e prazos de reembolso. Você pode ajustar o conteúdo depois.
        </p>
        <section className="border border-slate-200 rounded-xl p-5 space-y-3 text-sm text-slate-700">
          <p><strong>Prazo para solicitar:</strong> [Edite aqui]</p>
          <p><strong>Condições para aprovação:</strong> [Edite aqui]</p>
          <p><strong>Prazos de análise:</strong> [Edite aqui]</p>
          <p><strong>Prazos de estorno:</strong> [Edite aqui]</p>
          <p><strong>Canal de suporte:</strong> [Edite aqui]</p>
        </section>
      </div>
    </div>
  );
};
