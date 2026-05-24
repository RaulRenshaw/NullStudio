import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import Stripe from "stripe";

dotenv.config();

// Lazy-initialize stripe safely to prevent crash on startup if key is missing
let stripeClient: Stripe | null = null;
function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return null;
  }
  if (!stripeClient) {
    stripeClient = new Stripe(key, {
      apiVersion: "2025-01-27.acacia" as any,
    });
  }
  return stripeClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API endpoint FIRST to avoid being hijacked by the SPA fallback
  app.post("/api/create-checkout-session", async (req: express.Request, res: express.Response) => {
    try {
      const { items, successUrl, cancelUrl } = req.body;
      if (!items || !Array.isArray(items)) {
        return res.status(400).json({ error: "Carrinho de compras vazio ou inválido" });
      }

      const stripe = getStripe();
      if (!stripe) {
        return res.status(401).json({ 
          error: "Chave STRIPE_SECRET_KEY não encontrada no servidor. Para entrar na página de teste real da Stripe, configure sua 'STRIPE_SECRET_KEY' no painel de Configurações (Secrets) do AI Studio." 
        });
      }

      const lineItems = items.map((item: any) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: item.product.name,
            images: item.product.image ? [item.product.image] : [],
            description: item.product.description || "",
          },
          unit_amount: Math.round(item.product.price * 100),
        },
        quantity: item.quantity,
      }));

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: lineItems,
        mode: "payment",
        success_url: successUrl || `${req.headers.origin}/?payment=success`,
        cancel_url: cancelUrl || `${req.headers.origin}/?payment=cancel`,
      });

      return res.json({ id: session.id, url: session.url });
    } catch (err: any) {
      console.error("Stripe Session Creation Error:", err);
      return res.status(500).json({ error: err.message || "Erro ao produzir a sessão Stripe" });
    }
  });

  // Vite development vs production asset handling
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
