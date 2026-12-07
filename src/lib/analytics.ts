
import { supabase } from "./supabase";

function getSessionId() {
  const key = "nodo_analytics_session";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
}

export async function trackEvent(
  event_type: "page_view" | "product_view" | "product_click" | "channel_click" | "chatbot_open" | "chatbot_topic",
  extra: { product_id?: string; product_sku?: string; channel?: string; path?: string } = {}
) {
  try {
    await supabase.from("analytics_events").insert({
      session_id: getSessionId(),
      event_type,
      product_id: extra.product_id || null,
      product_sku: extra.product_sku || null,
      channel: extra.channel || null,
      path: extra.path || window.location.pathname
    });
  } catch {
    // Analytics must never break the storefront.
  }
}
