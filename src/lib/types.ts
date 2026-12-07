export type Product = {
  id: string;
  sku: string;
  name_en: string;
  name_ar: string;
  category: "pearls" | "crochet";
  price: number;
  description_en: string;
  description_ar: string;
  image_url: string;
  active: boolean;
  featured: boolean;
  created_at?: string;
};

export type StoreSettings = {
  id: number;
  brand_name: string;
  logo_url: string;
  eyebrow_en: string;
  eyebrow_ar: string;
  hero_title_en: string;
  hero_title_ar: string;
  hero_subtitle_en: string;
  hero_subtitle_ar: string;
  search_placeholder_en: string;
  search_placeholder_ar: string;
  footer_en: string;
  footer_ar: string;
  currency_en: string;
  currency_ar: string;
  whatsapp_number: string;
  telegram_username: string;
  facebook_url: string;
  contact_email: string;
  admin_notification_email: string;
  primary_color: string;
  accent_color: string;
  background_color: string;
  background_mode: "color" | "image";
  background_image_url: string;
  card_color: string;
  text_color: string;
  chatbot_title_en: string;
  chatbot_title_ar: string;
  chatbot_welcome_en: string;
  chatbot_welcome_ar: string;
  chatbot_fallback_en: string;
  chatbot_fallback_ar: string;
  product_reviews_enabled: boolean;
  product_review_submissions_enabled: boolean;
  general_reviews_enabled: boolean;
  general_review_submissions_enabled: boolean;
  customer_accounts_enabled: boolean;
  customer_cancellation_enabled: boolean;
};

export type ChatbotNode = { id:string; parent_id:string|null; sort_order:number; title_en:string; title_ar:string; answer_en:string; answer_ar:string; keywords_en:string; keywords_ar:string; active:boolean; };


export type AnalyticsEvent = {
  id: number;
  session_id: string;
  event_type: "page_view" | "product_view" | "product_click" | "channel_click" | "chatbot_open" | "chatbot_topic";
  product_id: string | null;
  product_sku: string | null;
  channel: string | null;
  path: string | null;
  created_at: string;
};


export type CartItem = {
  product: Product;
  quantity: number;
};

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  customer_address: string | null;
  notes: string | null;
  total_amount: number;
  status: "new" | "confirmed" | "in_progress" | "completed" | "cancelled";
  created_at: string;
  user_id?: string | null;
  cancelled_by_customer?: boolean;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
};

export type CustomerProfile = {
  user_id: string;
  username: string;
  full_name: string;
  phone: string;
  contact_email?: string | null;
  ordering_enabled?: boolean;
  created_at: string;
};

export type AdminCustomer = {
  user_id: string;
  username: string;
  full_name: string;
  phone: string;
  email: string;
  created_at: string;
  last_sign_in_at?: string | null;
  ordering_enabled: boolean;
  login_enabled: boolean;
  order_count: number;
  total_spent: number;
  latest_order_at: string | null;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  sku: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};


export type ProductReview = {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number;
  comment: string;
  approved: boolean;
  featured: boolean;
  created_at: string;
};

export type StoreReview = {
  id: string;
  customer_name: string;
  handling_rating: number;
  service_quality_rating: number;
  delivery_rating: number;
  overall_rating: number;
  comment: string;
  approved: boolean;
  featured: boolean;
  created_at: string;
};
