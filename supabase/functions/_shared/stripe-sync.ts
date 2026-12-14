// Writes a Stripe subscription's state into user_subscriptions,
// so people who pay by card actually get their plan.
// deno-lint-ignore-file no-explicit-any

export async function syncStripeSubscription(
  supabase: any,
  userId: string,
  sub: any,
  log: (step: string, details?: any) => void,
) {
  const productId = sub?.items?.data?.[0]?.price?.product as string | undefined;
  const periodEndSecs = sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end;
  const periodEnd = typeof periodEndSecs === "number" ? new Date(periodEndSecs * 1000).toISOString() : null;
  const isActive = sub?.status === "active" || sub?.status === "trialing";

  if (isActive && productId) {
    const { data: plan } = await supabase
      .from("subscription_plans")
      .select("id")
      .eq("stripe_product_id", productId)
      .maybeSingle();
    if (!plan) {
      log("No plan matches Stripe product", { productId });
      return;
    }
    const { error } = await supabase.from("user_subscriptions").upsert(
      {
        user_id: userId,
        plan_id: plan.id,
        status: "active",
        current_period_start: new Date().toISOString(),
        current_period_end: periodEnd,
        payment_provider: "stripe",
        stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null,
        stripe_subscription_id: sub.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) log("Upsert error", error);
    else log("Subscription synced from Stripe", { userId, planId: plan.id, periodEnd });
    return;
  }

  // Cancelled or unpaid: end the Stripe plan, but only if this is the subscription on file
  const { data: current } = await supabase
    .from("user_subscriptions")
    .select("id, stripe_subscription_id, payment_provider")
    .eq("user_id", userId)
    .maybeSingle();
  if (current && current.payment_provider === "stripe" && current.stripe_subscription_id === sub?.id) {
    await supabase
      .from("user_subscriptions")
      .update({ status: "expired", current_period_end: periodEnd ?? new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", current.id);
    log("Stripe subscription ended", { userId, status: sub?.status });
  }
}
