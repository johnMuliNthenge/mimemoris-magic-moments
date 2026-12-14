import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[MPESA-CALLBACK] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    const body = await req.json();
    logStep("Callback received", body);

    const stkCallback = body?.Body?.stkCallback;
    if (!stkCallback) {
      logStep("Invalid callback format");
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }));
    }

    const {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      ResultDesc,
    } = stkCallback;

    logStep("Processing callback", { CheckoutRequestID, ResultCode, ResultDesc });

    // --- SECURITY: Verify payment via Safaricom Query API before trusting callback ---
    const verifiedStatus = await verifyWithSafaricom(supabase, CheckoutRequestID);
    logStep("Safaricom verification result", { verifiedStatus });

    // Use verified status instead of trusting callback directly
    let status = verifiedStatus === "completed" ? "completed" : "failed";
    let resultDesc = ResultDesc;

    // Extract receipt number and amount paid from callback metadata
    let mpesaReceiptNumber = null;
    let paidAmount: number | null = null;
    if (stkCallback.CallbackMetadata?.Item) {
      const items = stkCallback.CallbackMetadata.Item;
      const receiptItem = items.find((i: any) => i.Name === "MpesaReceiptNumber");
      const amountItem = items.find((i: any) => i.Name === "Amount");
      mpesaReceiptNumber = receiptItem?.Value || null;
      paidAmount = amountItem?.Value != null ? Number(amountItem.Value) : null;
      logStep("Callback metadata", { mpesaReceiptNumber, paidAmount });
    }

    // Look up what we asked the customer to pay
    const { data: pending } = await supabase
      .from("mpesa_transactions")
      .select("id, amount, status")
      .eq("checkout_request_id", CheckoutRequestID)
      .maybeSingle();

    if (!pending) {
      logStep("No matching transaction, ignoring", { CheckoutRequestID });
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }));
    }
    if (pending.status === "completed") {
      logStep("Transaction already completed, ignoring repeat callback");
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }));
    }

    // The plan only activates when the full expected amount was paid
    if (status === "completed" && (paidAmount === null || paidAmount < Number(pending.amount))) {
      logStep("Amount mismatch, not activating", { expected: pending.amount, paidAmount });
      status = "failed";
      resultDesc = `Amount paid (${paidAmount ?? "unknown"}) is less than expected (${pending.amount})`;
    }

    // Update the transaction
    const { data: transaction, error: updateError } = await supabase
      .from("mpesa_transactions")
      .update({
        status,
        result_code: String(ResultCode),
        result_desc: resultDesc,
        mpesa_receipt_number: mpesaReceiptNumber,
        paid_amount: paidAmount,
      })
      .eq("id", pending.id)
      .select("*, plan:subscription_plans(*)")
      .single();

    if (updateError) {
      logStep("Update error", updateError);
    }

    // If payment verified as successful, activate subscription
    if (status === "completed" && transaction) {
      logStep("Activating subscription for user", { userId: transaction.user_id, planId: transaction.plan_id });

      const { data: existingSub } = await supabase
        .from("user_subscriptions")
        .select("id")
        .eq("user_id", transaction.user_id)
        .maybeSingle();

      const periodEnd = new Date();
      periodEnd.setMonth(periodEnd.getMonth() + 1);

      if (existingSub) {
        await supabase
          .from("user_subscriptions")
          .update({
            plan_id: transaction.plan_id,
            status: "active",
            current_period_start: new Date().toISOString(),
            current_period_end: periodEnd.toISOString(),
            memories_used_today: 0,
            payment_provider: "mpesa",
          })
          .eq("id", existingSub.id);
        logStep("Subscription updated");
      } else {
        await supabase.from("user_subscriptions").insert({
          user_id: transaction.user_id,
          plan_id: transaction.plan_id,
          status: "active",
          current_period_start: new Date().toISOString(),
          current_period_end: periodEnd.toISOString(),
          memories_used_today: 0,
          payment_provider: "mpesa",
        });
        logStep("Subscription created");
      }

      // Record the coupon use, now that the discounted payment went through
      if (transaction.coupon_id) {
        const { data: coupon } = await supabase
          .from("coupons")
          .select("id, discount_percentage, times_used")
          .eq("id", transaction.coupon_id)
          .maybeSingle();
        if (coupon) {
          await supabase.from("coupon_redemptions").insert({
            coupon_id: coupon.id,
            user_id: transaction.user_id,
            plan_id: transaction.plan_id,
            discount_percentage: coupon.discount_percentage,
            original_price: transaction.plan?.price_kes ?? transaction.amount,
            discounted_price: transaction.amount,
            payment_method: "mpesa",
          });
          await supabase
            .from("coupons")
            .update({ times_used: coupon.times_used + 1, updated_at: new Date().toISOString() })
            .eq("id", coupon.id);
          logStep("Coupon redemption recorded", { couponId: coupon.id });
        }
      }
    }

    return new Response(
      JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: msg });
    return new Response(
      JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }),
      { headers: { "Content-Type": "application/json" } }
    );
  }
});

/**
 * Verify the transaction status directly with Safaricom's STK Query API.
 * This prevents forged callbacks from activating subscriptions.
 */
async function verifyWithSafaricom(
  supabase: any,
  checkoutRequestId: string
): Promise<"completed" | "failed"> {
  try {
    // Get M-Pesa config for API credentials
    const { data: mpesaConfig, error: configError } = await supabase
      .from("mpesa_config")
      .select("*")
      .eq("is_active", true)
      .limit(1)
      .single();

    if (configError || !mpesaConfig) {
      logStep("Cannot verify: no M-Pesa config found");
      return "failed"; // Fail-safe: reject if we can't verify
    }

    const isSandbox = mpesaConfig.environment === "sandbox";
    const baseUrl = isSandbox
      ? "https://sandbox.safaricom.co.ke"
      : "https://api.safaricom.co.ke";

    // Get OAuth token
    const authString = btoa(`${mpesaConfig.consumer_key}:${mpesaConfig.consumer_secret}`);
    const tokenRes = await fetch(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      { headers: { Authorization: `Basic ${authString}` } }
    );
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      logStep("Verification OAuth failed", tokenData);
      return "failed";
    }

    // Generate timestamp and password for query
    const now = new Date();
    const timestamp =
      now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0") +
      String(now.getHours()).padStart(2, "0") +
      String(now.getMinutes()).padStart(2, "0") +
      String(now.getSeconds()).padStart(2, "0");

    const password = btoa(`${mpesaConfig.shortcode}${mpesaConfig.passkey}${timestamp}`);

    // Query Safaricom for the real transaction status
    const queryRes = await fetch(
      `${baseUrl}/mpesa/stkpushquery/v1/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          BusinessShortCode: mpesaConfig.shortcode,
          Password: password,
          Timestamp: timestamp,
          CheckoutRequestID: checkoutRequestId,
        }),
      }
    );

    const queryData = await queryRes.json();
    logStep("Safaricom query response", queryData);

    // ResultCode "0" means the transaction was successful
    if (queryData.ResultCode === "0" || queryData.ResultCode === 0) {
      return "completed";
    }

    return "failed";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logStep("Verification error", { message: msg });
    return "failed"; // Fail-safe: reject unverifiable transactions
  }
}
