// Receives Stripe events and keeps user_subscriptions in step with Stripe.
// Every request must carry a valid Stripe signature (STRIPE_WEBHOOK_SECRET).
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { syncStripeSubscription } from "../_shared/stripe-sync.ts";

const logStep = (step: string, details?: unknown) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!stripeKey || !webhookSecret) {
    logStep("Stripe is not configured");
    return new Response("Stripe not configured", { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, signature, webhookSecret, undefined, Stripe.createSubtleCryptoProvider(),
    );
  } catch (err) {
    logStep("Bad signature", { message: err instanceof Error ? err.message : String(err) });
    return new Response("Invalid signature", { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );

  try {
    logStep("Event", { type: event.type, id: event.id });
    let subscription: Stripe.Subscription | null = null;
    let userId: string | null = null;

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      userId = session.metadata?.user_id ?? null;
      if (session.subscription) {
        subscription = await stripe.subscriptions.retrieve(
          typeof session.subscription === "string" ? session.subscription : session.subscription.id,
        );
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      subscription = event.data.object as Stripe.Subscription;
      userId = subscription.metadata?.user_id ?? null;
    } else if (event.type === "invoice.paid") {
      const invoice = event.data.object as Stripe.Invoice & { subscription?: string };
      const subId = invoice.subscription ?? (invoice as any).parent?.subscription_details?.subscription;
      if (subId) {
        subscription = await stripe.subscriptions.retrieve(subId);
        userId = subscription.metadata?.user_id ?? null;
      }
    } else {
      return new Response(JSON.stringify({ received: true, ignored: event.type }), { status: 200 });
    }

    if (!subscription) return new Response(JSON.stringify({ received: true }), { status: 200 });

    // Older subscriptions have no user_id in metadata: match by the customer's email
    if (!userId) {
      const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      const { data: byCustomer } = await supabase
        .from("user_subscriptions")
        .select("user_id")
        .eq("stripe_customer_id", customerId)
        .maybeSingle();
      userId = byCustomer?.user_id ?? null;
      if (!userId) {
        const customer = await stripe.customers.retrieve(customerId);
        const email = !("deleted" in customer && customer.deleted) ? (customer as Stripe.Customer).email : null;
        if (email) {
          const { data: users } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
          userId = users?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id ?? null;
        }
      }
    }

    if (!userId) {
      logStep("Could not match subscription to a user", { subscriptionId: subscription.id });
      return new Response(JSON.stringify({ received: true, matched: false }), { status: 200 });
    }

    if (event.type === "customer.subscription.deleted") {
      subscription = { ...subscription, status: "canceled" } as Stripe.Subscription;
    }
    await syncStripeSubscription(supabase, userId, subscription, logStep);
    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logStep("ERROR", { message: msg });
    return new Response(JSON.stringify({ error: msg }), { status: 500 });
  }
});
