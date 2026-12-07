
import { Mail } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Product, StoreSettings } from "../lib/types";
import { useLanguage } from "../lib/language";
import { trackEvent } from "../lib/analytics";
import { useCart } from "../lib/cart";
import { WhatsAppIcon, TelegramIcon, FacebookIcon } from "./BrandIcon";
import ProductReviews from "./ProductReviews";

export default function ProductCard({ product, settings }: { product: Product; settings: StoreSettings }) {
  const { lang } = useLanguage();
  const { toggle, has } = useCart();
  const selected = has(product.id);
  const ref = useRef<HTMLElement | null>(null);

  const name = lang === "ar" ? product.name_ar : product.name_en;
  const desc = lang === "ar" ? product.description_ar : product.description_en;
  const currency = lang === "ar" ? settings.currency_ar : settings.currency_en;

  const message = lang === "ar"
    ? `مرحبًا، أنا مهتم بالمنتج ${product.name_ar} (${product.sku}) - السعر ${product.price} ${currency}.`
    : `Hello, I'm interested in ${product.name_en} (${product.sku}) - ${currency} ${product.price}.`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const key = `nodo_seen_${product.id}`;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        trackEvent("product_view", { product_id: product.id, product_sku: product.sku });
        obs.disconnect();
      }
    }, { threshold: 0.5 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [product.id, product.sku]);

  const channelClick = (channel:string) =>
    trackEvent("channel_click", { product_id: product.id, product_sku: product.sku, channel });

  const cleanWhatsapp = (settings.whatsapp_number || "").replace(/[^\d]/g, "");
  const cleanTelegram = (settings.telegram_username || "").replace(/^@/, "");

  return (
    <article className="product-card" ref={ref}>
      <img className="clickable-product" src={product.image_url || "https://placehold.co/800x600?text=Handmade+Product"} alt={name} />
      <div className="product-content">
        <span className="sku">{product.sku}</span>
        <h3>{name}</h3>
        <p>{desc}</p>
        <div className="price">
          {lang === "ar" ? `${product.price.toLocaleString()} ${currency}` : `${currency} ${product.price.toLocaleString()}`}
        </div>

        <label className="product-select">
          <input type="checkbox" checked={selected} onChange={e=>toggle(product,e.target.checked)} />
          <span>{lang === "ar" ? "أضف إلى الطلب" : "Add to order"}</span>
        </label>

        <div className="channels">
          {cleanWhatsapp && (
            <a className="social-link whatsapp" target="_blank" rel="noreferrer"
               onClick={()=>channelClick("whatsapp")}
               href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(message)}`}>
              <WhatsAppIcon/> <span>{lang === "ar" ? "واتساب" : "WhatsApp"}</span>
            </a>
          )}
          {cleanTelegram && (
            <a className="social-link telegram" target="_blank" rel="noreferrer"
               onClick={()=>channelClick("telegram")}
               href={`https://t.me/${cleanTelegram}`}>
              <TelegramIcon/> <span>{lang === "ar" ? "تيليجرام" : "Telegram"}</span>
            </a>
          )}
          {settings.facebook_url && (
            <a className="social-link facebook" target="_blank" rel="noreferrer"
               onClick={()=>channelClick("facebook")} href={settings.facebook_url}>
              <FacebookIcon/> <span>{lang === "ar" ? "فيسبوك" : "Facebook"}</span>
            </a>
          )}
          {settings.contact_email && (
            <a className="social-link email" onClick={()=>channelClick("email")}
               href={`mailto:${settings.contact_email}?subject=${encodeURIComponent(product.sku)}&body=${encodeURIComponent(message)}`}>
              <Mail size={18}/> <span>{lang === "ar" ? "البريد" : "Email"}</span>
            </a>
          )}
        </div>
        {settings.product_reviews_enabled&&<ProductReviews product={product} allowSubmit={settings.product_review_submissions_enabled}/>}
      </div>
    </article>
  );
}
