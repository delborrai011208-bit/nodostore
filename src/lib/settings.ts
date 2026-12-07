
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { StoreSettings } from "./types";

export const fallbackSettings: StoreSettings = {
  id: 1,
  brand_name: "Nodo-Store",
  logo_url: "",
  eyebrow_en: "HANDMADE • PEARLS • CROCHET",
  eyebrow_ar: "يدوي • لؤلؤ • كروشيه",
  hero_title_en: "Beautiful handmade pieces. Simple ways to order.",
  hero_title_ar: "منتجات يدوية جميلة. وطرق سهلة للطلب.",
  hero_subtitle_en: "Discover curated pearl and crochet products and contact us instantly through your preferred channel.",
  hero_subtitle_ar: "اكتشف منتجات مختارة من اللؤلؤ والكروشيه وتواصل معنا فورًا عبر القناة التي تفضلها.",
  search_placeholder_en: "Search by name or product code...",
  search_placeholder_ar: "ابحث بالاسم أو كود المنتج...",
  footer_en: "All rights reserved.",
  footer_ar: "جميع الحقوق محفوظة.",
  currency_en: "EGP",
  currency_ar: "جنيه",
  whatsapp_number: import.meta.env.VITE_WHATSAPP_NUMBER || "",
  telegram_username: import.meta.env.VITE_TELEGRAM_USERNAME || "",
  facebook_url: import.meta.env.VITE_FACEBOOK_URL || "",
  contact_email: import.meta.env.VITE_CONTACT_EMAIL || "",
  admin_notification_email: "",
  primary_color: "#222222",
  accent_color: "#8B5E55",
  background_color: "#FFFAF8",
  background_mode: "color",
  background_image_url: "",
  card_color: "#FFFFFF",
  text_color: "#222222",
  chatbot_title_en: "Instant Help",
  chatbot_title_ar: "مساعدة فورية",
  chatbot_welcome_en: "Hi! How can I help you?",
  chatbot_welcome_ar: "مرحبًا! كيف يمكنني مساعدتك؟",
  chatbot_fallback_en: "I could not find a direct answer. Choose a topic below or contact us.",
  chatbot_fallback_ar: "لم أجد إجابة مباشرة. اختر أحد الموضوعات أو تواصل معنا.",
  product_reviews_enabled: true,
  product_review_submissions_enabled: true,
  general_reviews_enabled: true,
  general_review_submissions_enabled: true,
  customer_accounts_enabled: true,
  customer_cancellation_enabled: true
};

export function useStoreSettings() {
  const [settings, setSettings] = useState<StoreSettings>(fallbackSettings);

  async function reload() {
    const { data } = await supabase.from("store_settings").select("*").eq("id", 1).maybeSingle();
    if (data) setSettings({ ...fallbackSettings, ...data } as StoreSettings);
  }

  useEffect(() => { reload(); }, []);
  return { settings, setSettings, reload };
}
