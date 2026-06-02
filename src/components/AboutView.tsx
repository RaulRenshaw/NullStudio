import React from "react";
import { useApp } from "../context";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";

export const AboutView: React.FC = () => {
  const { setView } = useApp();
  const location = useLocation();
  useSeoMeta({
    title: "Sobre",
    description: "Conheça a VOID Shop, nossa proposta e visão de marca.",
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
        <h1 className="text-3xl font-black">Sobre a VoidX</h1>
        <p className="text-sm text-slate-700 leading-relaxed">
          Esta é uma página base para você editar com a história da marca, propósito, diferenciais, tecnologia e visão.
        </p>
        <section className="border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-lg font-bold">Missão</h2>
          <p className="text-sm text-slate-700">[Edite aqui]</p>
          <h2 className="text-lg font-bold">Visão</h2>
          <p className="text-sm text-slate-700">[Edite aqui]</p>
          <h2 className="text-lg font-bold">Valores</h2>
          <p className="text-sm text-slate-700">[Edite aqui]</p>
        </section>
      </div>
    </div>
  );
};
