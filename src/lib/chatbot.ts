type Answer = { answer: string; links?: { label: string; href: string }[] };

const normalized = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

const rules: { keywords: string[]; answer: string }[] = [
  {
    keywords: ["price", "cost", "سعر", "الاسعار", "الأسعار", "كام"],
    answer: "Prices are shown on every product page. If you send me the product code, I can help you identify it."
  },
  {
    keywords: ["delivery", "shipping", "توصيل", "شحن"],
    answer: "Delivery availability and fees depend on your location. Please contact us on WhatsApp with your city and product code."
  },
  {
    keywords: ["custom", "customize", "personalize", "تفصيل", "مقاس", "تخصيص"],
    answer: "Many handmade items can be customized in color, size, or design. Send the product code and requested changes on WhatsApp."
  },
  {
    keywords: ["payment", "pay", "دفع", "كاش", "cash"],
    answer: "Available payment methods can vary by order. Please contact us to confirm the payment option for your location."
  },
  {
    keywords: ["return", "exchange", "refund", "استرجاع", "استبدال"],
    answer: "Returns and exchanges depend on the item condition and whether it was customized. Contact us with the order details for confirmation."
  },
  {
    keywords: ["pearls", "pearl", "لؤلؤ", "لولي"],
    answer: "You can browse our pearl collection from the Pearls category. Each item has a unique SKU for easy inquiry."
  },
  {
    keywords: ["crochet", "كروشيه", "كروشية"],
    answer: "You can browse bags, accessories, decor, and other handmade crochet items from the Crochet category."
  }
];

export function botReply(input: string): Answer {
  const q = normalized(input);
  const match = rules.find(r => r.keywords.some(k => q.includes(normalized(k))));
  if (match) return { answer: match.answer };
  return {
    answer: "I can help with prices, delivery, customization, payment, returns, pearls, and crochet. For anything else, please contact us.",
    links: [
      { label: "WhatsApp", href: "#whatsapp" },
      { label: "Email", href: "#email" }
    ]
  };
}
