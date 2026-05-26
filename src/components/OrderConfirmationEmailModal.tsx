import React from "react";
import { X, Mail, CheckCircle2 } from "lucide-react";
import { Order } from "../types";

interface OrderConfirmationEmailModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderConfirmationEmailModal: React.FC<OrderConfirmationEmailModalProps> = ({
  order,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/90 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-xl rounded-xl border border-outline-variant bg-surface-container overflow-hidden">
        <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Mail className="w-4 h-4 text-primary" />
            Confirmacao de Email
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-sm">
          <div className="flex items-start gap-2 rounded-lg border border-green-600/30 bg-green-600/10 p-3 text-green-300">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <span>O email do pedido e enviado automaticamente apos confirmacao do pagamento.</span>
          </div>
          <div className="rounded-lg border border-outline-variant bg-surface p-3">
            <p className="text-outline text-xs">Pedido</p>
            <p className="font-mono font-bold">{order.displayId || order.id}</p>
            <p className="text-outline text-xs mt-2">Total</p>
            <p className="font-mono font-bold">R${order.grandTotal.toFixed(2)}</p>
          </div>
        </div>

        <div className="border-t border-outline-variant px-4 py-3 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-bold text-xs uppercase tracking-wider"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

