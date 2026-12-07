-- Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  name_en text not null,
  name_ar text not null default '',
  category text not null check (category in ('pearls','crochet')),
  price numeric(12,2) not null default 0,
  description_en text not null default '',
  description_ar text not null default '',
  image_url text not null default '',
  active boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
on public.products for select
using (active = true or auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert products" on public.products;
create policy "Authenticated users can insert products"
on public.products for insert
to authenticated
with check (true);

drop policy if exists "Authenticated users can update products" on public.products;
create policy "Authenticated users can update products"
on public.products for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated users can delete products" on public.products;
create policy "Authenticated users can delete products"
on public.products for delete
to authenticated
using (true);

insert into public.products
(sku,name_en,name_ar,category,price,description_en,description_ar,image_url,active,featured)
values
('PN-001','Classic Pearl Bracelet','سوار لؤلؤ كلاسيكي','pearls',650,'Elegant handmade pearl bracelet.','سوار لؤلؤ أنيق مصنوع يدويًا.','https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=80',true,true),
('CR-001','Crochet Tote Bag','شنطة كروشيه','crochet',900,'Handmade crochet tote bag for everyday use.','شنطة كروشيه مصنوعة يدويًا للاستخدام اليومي.','https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=900&q=80',true,true)
on conflict (sku) do nothing;


create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Nodo-Store',
  hero_title_en text not null default 'Beautiful handmade pieces. Simple ways to order.',
  hero_title_ar text not null default 'منتجات يدوية جميلة. وطرق سهلة للطلب.',
  hero_subtitle_en text not null default 'Discover curated pearl and crochet products and contact us instantly through your preferred channel.',
  hero_subtitle_ar text not null default 'اكتشف منتجات مختارة من اللؤلؤ والكروشيه وتواصل معنا فورًا عبر القناة التي تفضلها.',
  whatsapp_number text not null default '',
  telegram_username text not null default '',
  facebook_url text not null default '',
  contact_email text not null default ''
);
alter table public.store_settings enable row level security;
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings for select using (true);
drop policy if exists "Authenticated users can update store settings" on public.store_settings;
create policy "Authenticated users can update store settings" on public.store_settings for update to authenticated using (true) with check (true);
drop policy if exists "Authenticated users can insert store settings" on public.store_settings;
create policy "Authenticated users can insert store settings" on public.store_settings for insert to authenticated with check (true);
insert into public.store_settings (id,brand_name) values (1,'Nodo-Store') on conflict (id) do nothing;


-- V3 additions
alter table public.store_settings add column if not exists logo_url text not null default '', add column if not exists eyebrow_en text not null default 'HANDMADE • PEARLS • CROCHET', add column if not exists eyebrow_ar text not null default 'يدوي • لؤلؤ • كروشيه', add column if not exists search_placeholder_en text not null default 'Search by name or product code...', add column if not exists search_placeholder_ar text not null default 'ابحث بالاسم أو كود المنتج...', add column if not exists footer_en text not null default 'All rights reserved.', add column if not exists footer_ar text not null default 'جميع الحقوق محفوظة.', add column if not exists currency_en text not null default 'EGP', add column if not exists currency_ar text not null default 'جنيه';
create table if not exists public.chatbot_nodes (id uuid primary key default gen_random_uuid(), parent_id uuid null references public.chatbot_nodes(id) on delete cascade, sort_order integer not null default 0, title_en text not null, title_ar text not null default '', answer_en text not null default '', answer_ar text not null default '', keywords_en text not null default '', keywords_ar text not null default '', active boolean not null default true, created_at timestamptz not null default now());
alter table public.chatbot_nodes enable row level security;
drop policy if exists "Public can read active chatbot nodes" on public.chatbot_nodes; create policy "Public can read active chatbot nodes" on public.chatbot_nodes for select using (active=true or auth.role()='authenticated');
drop policy if exists "Authenticated users can insert chatbot nodes" on public.chatbot_nodes; create policy "Authenticated users can insert chatbot nodes" on public.chatbot_nodes for insert to authenticated with check (true);
drop policy if exists "Authenticated users can update chatbot nodes" on public.chatbot_nodes; create policy "Authenticated users can update chatbot nodes" on public.chatbot_nodes for update to authenticated using (true) with check (true);
drop policy if exists "Authenticated users can delete chatbot nodes" on public.chatbot_nodes; create policy "Authenticated users can delete chatbot nodes" on public.chatbot_nodes for delete to authenticated using (true);
insert into storage.buckets (id,name,public) values ('product-images','product-images',true) on conflict (id) do update set public=true;
drop policy if exists "Public can view product images" on storage.objects; create policy "Public can view product images" on storage.objects for select using (bucket_id='product-images');
drop policy if exists "Authenticated users can upload product images" on storage.objects; create policy "Authenticated users can upload product images" on storage.objects for insert to authenticated with check (bucket_id='product-images');
drop policy if exists "Authenticated users can update product images" on storage.objects; create policy "Authenticated users can update product images" on storage.objects for update to authenticated using (bucket_id='product-images') with check (bucket_id='product-images');
drop policy if exists "Authenticated users can delete product images" on storage.objects; create policy "Authenticated users can delete product images" on storage.objects for delete to authenticated using (bucket_id='product-images');


-- =========================================================
-- V4 additions: theme, chatbot presentation, analytics
-- =========================================================

alter table public.store_settings
  add column if not exists primary_color text not null default '#222222',
  add column if not exists accent_color text not null default '#8B5E55',
  add column if not exists background_color text not null default '#FFFAF8',
  add column if not exists card_color text not null default '#FFFFFF',
  add column if not exists text_color text not null default '#222222',
  add column if not exists chatbot_title_en text not null default 'Instant Help',
  add column if not exists chatbot_title_ar text not null default 'مساعدة فورية',
  add column if not exists chatbot_welcome_en text not null default 'Hi! How can I help you?',
  add column if not exists chatbot_welcome_ar text not null default 'مرحبًا! كيف يمكنني مساعدتك؟',
  add column if not exists chatbot_fallback_en text not null default 'I could not find a direct answer. Choose a topic below or contact us.',
  add column if not exists chatbot_fallback_ar text not null default 'لم أجد إجابة مباشرة. اختر أحد الموضوعات أو تواصل معنا.';

create table if not exists public.analytics_events (
  id bigint generated by default as identity primary key,
  session_id text not null,
  event_type text not null check (event_type in ('page_view','product_view','product_click','channel_click','chatbot_open','chatbot_topic')),
  product_id uuid null references public.products(id) on delete set null,
  product_sku text null,
  channel text null,
  path text null,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_created_at_idx on public.analytics_events(created_at desc);
create index if not exists analytics_events_product_sku_idx on public.analytics_events(product_sku);
create index if not exists analytics_events_session_idx on public.analytics_events(session_id);

alter table public.analytics_events enable row level security;

drop policy if exists "Anyone can insert anonymous analytics" on public.analytics_events;
create policy "Anyone can insert anonymous analytics"
on public.analytics_events for insert
to anon, authenticated
with check (true);

drop policy if exists "Authenticated users can read analytics" on public.analytics_events;
create policy "Authenticated users can read analytics"
on public.analytics_events for select
to authenticated
using (true);

drop policy if exists "Authenticated users can delete analytics" on public.analytics_events;
create policy "Authenticated users can delete analytics"
on public.analytics_events for delete
to authenticated
using (true);

-- Seed some editable chatbot topics if the table is empty.
insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,10,'Prices','الأسعار',
'Prices are shown on each product. Send the product code if you need help.',
'الأسعار موضحة على كل منتج. أرسل كود المنتج إذا كنت تحتاج مساعدة.',
'price,cost,how much','سعر,الأسعار,كام',true
where not exists (select 1 from public.chatbot_nodes);

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,20,'Delivery','التوصيل',
'Delivery availability and fees depend on your location. Please send your city and product code.',
'التوصيل وتكلفته يعتمدان على موقعك. أرسل المدينة وكود المنتج.',
'delivery,shipping','توصيل,شحن',true
where not exists (select 1 from public.chatbot_nodes where title_en='Delivery');


-- =========================================================
-- V5 additions: cart orders + admin notifications
-- =========================================================

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text null,
  customer_address text null,
  notes text null,
  total_amount numeric(12,2) not null default 0,
  status text not null default 'new'
    check (status in ('new','confirmed','in_progress','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid null references public.products(id) on delete set null,
  sku text not null,
  product_name text not null,
  unit_price numeric(12,2) not null,
  quantity integer not null default 1 check (quantity > 0),
  line_total numeric(12,2) not null
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Authenticated users can read orders" on public.orders;
create policy "Authenticated users can read orders"
on public.orders for select
to authenticated
using (true);

drop policy if exists "Authenticated users can update orders" on public.orders;
create policy "Authenticated users can update orders"
on public.orders for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated users can read order items" on public.order_items;
create policy "Authenticated users can read order items"
on public.order_items for select
to authenticated
using (true);

-- Public order creation is done through this RPC so customers never get direct
-- SELECT/UPDATE access to the order tables.
create or replace function public.create_catalog_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_address text,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
begin
  if coalesce(trim(p_customer_name),'') = '' then
    raise exception 'Customer name is required';
  end if;
  if coalesce(trim(p_customer_phone),'') = '' then
    raise exception 'Customer phone is required';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one product';
  end if;

  v_order_number := 'ND-' || to_char(now(),'YYYYMMDD') || '-' ||
                    upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into public.orders (
    order_number, customer_name, customer_phone, customer_email,
    customer_address, notes, total_amount, status
  ) values (
    v_order_number, trim(p_customer_name), trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email,'')),''),
    nullif(trim(coalesce(p_customer_address,'')),''),
    nullif(trim(coalesce(p_notes,'')),''),
    0, 'new'
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1, coalesce((v_item->>'quantity')::integer,1));

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
      and active = true;

    if not found then
      raise exception 'Invalid or inactive product';
    end if;

    insert into public.order_items (
      order_id, product_id, sku, product_name, unit_price, quantity, line_total
    ) values (
      v_order_id, v_product.id, v_product.sku, v_product.name_en,
      v_product.price, v_qty, v_product.price * v_qty
    );

    v_total := v_total + (v_product.price * v_qty);
  end loop;

  update public.orders set total_amount = v_total where id = v_order_id;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total
  );
end;
$$;

revoke all on function public.create_catalog_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.create_catalog_order(text,text,text,text,text,jsonb) to anon, authenticated;


-- =========================================================
-- V5.1 fixes: editable branding upload + notification email
-- =========================================================

alter table public.store_settings
  add column if not exists admin_notification_email text not null default '';

-- Branding image bucket.
insert into storage.buckets (id, name, public)
values ('branding-images', 'branding-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view branding images" on storage.objects;
create policy "Public can view branding images"
on storage.objects for select
using (bucket_id = 'branding-images');

drop policy if exists "Authenticated users can upload branding images" on storage.objects;
create policy "Authenticated users can upload branding images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'branding-images');

drop policy if exists "Authenticated users can update branding images" on storage.objects;
create policy "Authenticated users can update branding images"
on storage.objects for update
to authenticated
using (bucket_id = 'branding-images')
with check (bucket_id = 'branding-images');

drop policy if exists "Authenticated users can delete branding images" on storage.objects;
create policy "Authenticated users can delete branding images"
on storage.objects for delete
to authenticated
using (bucket_id = 'branding-images');

-- =========================================================
-- V5.2: Admin maintenance / destructive actions
-- =========================================================

drop policy if exists "Authenticated users can delete orders" on public.orders;
create policy "Authenticated users can delete orders"
on public.orders for delete
to authenticated
using (true);

drop policy if exists "Authenticated users can delete order items" on public.order_items;
create policy "Authenticated users can delete order items"
on public.order_items for delete
to authenticated
using (true);


-- =========================================================
-- V5.3: Website background image / solid color switching
-- =========================================================
alter table public.store_settings
  add column if not exists background_mode text not null default 'color'
    check (background_mode in ('color','image')),
  add column if not exists background_image_url text not null default '';


-- =========================================================
-- V5.4: Customer reviews, store feedback and FAQ starter tree
-- =========================================================

alter table public.store_settings
  add column if not exists product_reviews_enabled boolean not null default true,
  add column if not exists general_reviews_enabled boolean not null default true;

-- Product-specific reviews
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 1000),
  approved boolean not null default false,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists product_reviews_product_idx on public.product_reviews(product_id);
create index if not exists product_reviews_approved_idx on public.product_reviews(approved, created_at desc);

alter table public.product_reviews enable row level security;

drop policy if exists "Public can read approved product reviews" on public.product_reviews;
create policy "Public can read approved product reviews"
on public.product_reviews for select
to anon
using (approved = true);

drop policy if exists "Authenticated can read product reviews" on public.product_reviews;
create policy "Authenticated can read product reviews"
on public.product_reviews for select
to authenticated
using (true);

drop policy if exists "Public can submit product reviews" on public.product_reviews;
create policy "Public can submit product reviews"
on public.product_reviews for insert
to anon, authenticated
with check (approved = false and featured = false);

drop policy if exists "Authenticated can moderate product reviews" on public.product_reviews;
create policy "Authenticated can moderate product reviews"
on public.product_reviews for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated can delete product reviews" on public.product_reviews;
create policy "Authenticated can delete product reviews"
on public.product_reviews for delete
to authenticated
using (true);

-- Overall store/service feedback
create table if not exists public.store_reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  handling_rating integer not null check (handling_rating between 1 and 5),
  service_quality_rating integer not null check (service_quality_rating between 1 and 5),
  delivery_rating integer not null check (delivery_rating between 1 and 5),
  overall_rating integer not null check (overall_rating between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 1200),
  approved boolean not null default false,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists store_reviews_approved_idx on public.store_reviews(approved, created_at desc);

alter table public.store_reviews enable row level security;

drop policy if exists "Public can read approved store reviews" on public.store_reviews;
create policy "Public can read approved store reviews"
on public.store_reviews for select
to anon
using (approved = true);

drop policy if exists "Authenticated can read store reviews" on public.store_reviews;
create policy "Authenticated can read store reviews"
on public.store_reviews for select
to authenticated
using (true);

drop policy if exists "Public can submit store reviews" on public.store_reviews;
create policy "Public can submit store reviews"
on public.store_reviews for insert
to anon, authenticated
with check (approved = false and featured = false);

drop policy if exists "Authenticated can moderate store reviews" on public.store_reviews;
create policy "Authenticated can moderate store reviews"
on public.store_reviews for update
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated can delete store reviews" on public.store_reviews;
create policy "Authenticated can delete store reviews"
on public.store_reviews for delete
to authenticated
using (true);

-- ---------------------------------------------------------
-- Starter FAQ tree for handmade pearls & crochet
-- Admin can edit, deactivate or delete every item afterwards.
-- ---------------------------------------------------------

-- Main topic: Ordering & Customization
insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,100,'Ordering & Customization','الطلب والتخصيص','','',
'order,custom,customize,personalized','طلب,تخصيص,مخصص,تفصيل',true
where not exists (select 1 from public.chatbot_nodes where title_en='Ordering & Customization');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,110,'How do I place an order?','كيف أطلب؟',
'Choose the products you want, add them to your order, open the cart, enter your details and submit. We will then contact you to confirm availability and delivery.',
'اختر المنتجات التي تريدها وأضفها إلى الطلب، ثم افتح السلة وأدخل بياناتك وأرسل الطلب. سنتواصل معك بعد ذلك لتأكيد التوفر والتوصيل.',
'how to order,place order,buy,checkout','كيف اطلب,طلب,شراء,السلة',true
from public.chatbot_nodes p
where p.title_en='Ordering & Customization'
and not exists (select 1 from public.chatbot_nodes where title_en='How do I place an order?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,120,'Can I request a custom design?','هل يمكن طلب تصميم مخصص؟',
'Yes. Customization depends on the product, materials and required design. Send us the product reference, preferred colors, size and any inspiration photo through WhatsApp.',
'نعم. يعتمد التخصيص على المنتج والخامات والتصميم المطلوب. أرسل لنا كود المنتج والألوان والمقاس وأي صورة مرجعية عبر واتساب.',
'custom design,color,size,personalized,name','تصميم مخصص,لون,مقاس,اسم,تفصيل',true
from public.chatbot_nodes p
where p.title_en='Ordering & Customization'
and not exists (select 1 from public.chatbot_nodes where title_en='Can I request a custom design?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,130,'Do you offer gift wrapping?','هل يوجد تغليف للهدايا؟',
'Gift wrapping can be requested when confirming your order. Availability and any extra charge can be confirmed before delivery.',
'يمكن طلب تغليف الهدايا عند تأكيد الطلب. سيتم تأكيد التوفر وأي تكلفة إضافية قبل التوصيل.',
'gift,gift wrap,wrapping,present','هدية,تغليف,تغليف هدايا',true
from public.chatbot_nodes p
where p.title_en='Ordering & Customization'
and not exists (select 1 from public.chatbot_nodes where title_en='Do you offer gift wrapping?');

-- Main topic: Delivery & Payment
insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,200,'Delivery & Payment','التوصيل والدفع','','',
'delivery,shipping,payment,cash','توصيل,شحن,دفع,كاش',true
where not exists (select 1 from public.chatbot_nodes where title_en='Delivery & Payment');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,210,'How long does delivery take?','كم يستغرق التوصيل؟',
'Delivery time depends on your location and whether the item is ready-made or customized. We confirm the expected delivery date when your order is confirmed.',
'يعتمد وقت التوصيل على موقعك وما إذا كان المنتج جاهزًا أو مخصصًا. نؤكد موعد التوصيل المتوقع عند تأكيد طلبك.',
'delivery time,when arrive,shipping time,how long','وقت التوصيل,مدة الشحن,امتى يوصل,موعد التوصيل',true
from public.chatbot_nodes p
where p.title_en='Delivery & Payment'
and not exists (select 1 from public.chatbot_nodes where title_en='How long does delivery take?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,220,'How much is delivery?','ما تكلفة التوصيل؟',
'Delivery fees depend on the destination and order details. Send us your city or area and we will confirm the delivery charge.',
'تعتمد تكلفة التوصيل على المنطقة وتفاصيل الطلب. أرسل لنا المدينة أو المنطقة وسنؤكد تكلفة التوصيل.',
'delivery fee,shipping fee,cost delivery','تكلفة التوصيل,سعر الشحن,مصاريف الشحن',true
from public.chatbot_nodes p
where p.title_en='Delivery & Payment'
and not exists (select 1 from public.chatbot_nodes where title_en='How much is delivery?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,230,'What payment methods are available?','ما طرق الدفع المتاحة؟',
'Available payment methods are confirmed when the order is accepted. Contact us if you need a specific payment option.',
'يتم تأكيد طرق الدفع المتاحة عند قبول الطلب. تواصل معنا إذا كنت تحتاج إلى طريقة دفع محددة.',
'payment,pay,cash,card,instapay,wallet','دفع,كاش,بطاقة,انستاباي,محفظة',true
from public.chatbot_nodes p
where p.title_en='Delivery & Payment'
and not exists (select 1 from public.chatbot_nodes where title_en='What payment methods are available?');

-- Main topic: Products & Care
insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,300,'Products & Care','المنتجات والعناية','','',
'care,clean,material,pearls,crochet','عناية,تنظيف,خامة,لؤلؤ,كروشيه',true
where not exists (select 1 from public.chatbot_nodes where title_en='Products & Care');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,310,'How should I care for pearl items?','كيف أعتني بمنتجات اللؤلؤ؟',
'Keep pearl items away from perfume, chemicals and excess moisture. Wipe gently with a soft dry cloth after use and store separately to reduce scratching.',
'احفظ منتجات اللؤلؤ بعيدًا عن العطور والمواد الكيميائية والرطوبة الزائدة. امسحها بلطف بقطعة قماش ناعمة وجافة بعد الاستخدام واحفظها منفصلة لتقليل الخدوش.',
'pearl care,clean pearls,perfume,pearls','العناية باللؤلؤ,تنظيف اللؤلؤ,عطر,لؤلؤ',true
from public.chatbot_nodes p
where p.title_en='Products & Care'
and not exists (select 1 from public.chatbot_nodes where title_en='How should I care for pearl items?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,320,'How should I care for crochet items?','كيف أعتني بمنتجات الكروشيه؟',
'For crochet items, gentle hand cleaning is usually best. Avoid harsh detergents, twisting and high heat. Let the item dry flat and reshape gently if needed.',
'بالنسبة لمنتجات الكروشيه، يفضل التنظيف اليدوي بلطف. تجنب المنظفات القوية والعصر والحرارة العالية، واترك المنتج ليجف بشكل مسطح مع إعادة تشكيله بلطف عند الحاجة.',
'crochet care,wash crochet,clean crochet','العناية بالكروشيه,غسل الكروشيه,تنظيف الكروشيه',true
from public.chatbot_nodes p
where p.title_en='Products & Care'
and not exists (select 1 from public.chatbot_nodes where title_en='How should I care for crochet items?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,330,'Are the products handmade?','هل المنتجات مصنوعة يدويًا؟',
'Our catalog focuses on handmade pearl and crochet pieces. Product descriptions show the available details, and you can contact us for more information about a specific item.',
'يركز الكتالوج على منتجات اللؤلؤ والكروشيه المصنوعة يدويًا. توضح أوصاف المنتجات التفاصيل المتاحة ويمكنك التواصل معنا لمعرفة المزيد عن منتج محدد.',
'handmade,material,made by hand','يدوي,مصنوع يدوي,خامة',true
from public.chatbot_nodes p
where p.title_en='Products & Care'
and not exists (select 1 from public.chatbot_nodes where title_en='Are the products handmade?');

-- Main topic: Returns & Problems
insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,400,'Returns & Order Problems','الاستبدال ومشكلات الطلب','','',
'return,exchange,damage,wrong order,problem','استرجاع,استبدال,تالف,خطأ,مشكلة',true
where not exists (select 1 from public.chatbot_nodes where title_en='Returns & Order Problems');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,410,'Can I exchange or return an item?','هل يمكن الاستبدال أو الاسترجاع؟',
'Please contact us as soon as possible with your order details. Eligibility depends on the item condition and whether it was customized. We will explain the available option for your case.',
'يرجى التواصل معنا في أقرب وقت مع تفاصيل الطلب. تعتمد إمكانية الاستبدال أو الاسترجاع على حالة المنتج وما إذا كان مخصصًا، وسنوضح لك الخيار المتاح لحالتك.',
'return,exchange,refund','استرجاع,استبدال,مرتجع,فلوس',true
from public.chatbot_nodes p
where p.title_en='Returns & Order Problems'
and not exists (select 1 from public.chatbot_nodes where title_en='Can I exchange or return an item?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,420,'What if my item arrives damaged?','ماذا أفعل إذا وصل المنتج تالفًا؟',
'Contact us promptly and send clear photos of the item and packaging together with your order number. We will review the case and arrange the appropriate solution.',
'تواصل معنا سريعًا وأرسل صورًا واضحة للمنتج والتغليف مع رقم الطلب. سنراجع الحالة ونرتب الحل المناسب.',
'damaged,broken,wrong item,problem order','تالف,مكسور,منتج خطأ,مشكلة الطلب',true
from public.chatbot_nodes p
where p.title_en='Returns & Order Problems'
and not exists (select 1 from public.chatbot_nodes where title_en='What if my item arrives damaged?');

-- Main topic: Availability & Sizing
insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select null,500,'Availability & Sizing','التوفر والمقاسات','','',
'available,stock,size,measurement','متوفر,مخزون,مقاس,قياس',true
where not exists (select 1 from public.chatbot_nodes where title_en='Availability & Sizing');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,510,'Is this item available now?','هل المنتج متوفر الآن؟',
'Availability may change because many pieces are handmade. Submit the product in your order or send us its code and we will confirm current availability.',
'قد يتغير التوفر لأن كثيرًا من القطع مصنوعة يدويًا. أضف المنتج إلى طلبك أو أرسل لنا كوده وسنؤكد التوفر الحالي.',
'available,in stock,stock,availability','متوفر,المخزون,توفر,موجود',true
from public.chatbot_nodes p
where p.title_en='Availability & Sizing'
and not exists (select 1 from public.chatbot_nodes where title_en='Is this item available now?');

insert into public.chatbot_nodes
(parent_id,sort_order,title_en,title_ar,answer_en,answer_ar,keywords_en,keywords_ar,active)
select p.id,520,'Can I request another size?','هل يمكن طلب مقاس مختلف؟',
'For products that support sizing, send us the required measurement before confirmation. We will tell you whether that product can be adjusted or made to size.',
'بالنسبة للمنتجات التي تسمح بتغيير المقاس، أرسل لنا القياس المطلوب قبل التأكيد وسنخبرك إذا كان يمكن تعديل المنتج أو تنفيذه بالمقاس.',
'size,measurement,larger,smaller,length','مقاس,قياس,أكبر,أصغر,طول',true
from public.chatbot_nodes p
where p.title_en='Availability & Sizing'
and not exists (select 1 from public.chatbot_nodes where title_en='Can I request another size?');

-- V5.5 separate visibility/submission controls
alter table public.store_settings
  add column if not exists product_review_submissions_enabled boolean not null default true,
  add column if not exists general_review_submissions_enabled boolean not null default true;


-- =========================================================
-- V5.6: Customer accounts, order tracking and cancellation
-- =========================================================

alter table public.store_settings
  add column if not exists customer_accounts_enabled boolean not null default true,
  add column if not exists customer_cancellation_enabled boolean not null default true;


-- Customer profile. Supabase Auth continues to store passwords securely.
create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9._-]{3,30}$'),
  full_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

-- Admin registry. The schema automatically recognizes the account whose
-- email matches store_settings.admin_notification_email; this table is also
-- available as an explicit fallback for additional admins.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists(select 1 from public.admin_users a where a.user_id = auth.uid())
    or exists(
      select 1
      from public.store_settings s
      where s.id=1
        and coalesce(trim(s.admin_notification_email),'') <> ''
        and lower(s.admin_notification_email)=lower(coalesce(auth.jwt()->>'email',''))
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Automatically create the customer profile from sign-up metadata.
create or replace function public.handle_new_customer_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
begin
  v_username := lower(trim(coalesce(new.raw_user_meta_data->>'username','')));
  if v_username = '' then
    v_username := 'user-' || lower(substr(replace(new.id::text,'-',''),1,10));
  end if;

  insert into public.customer_profiles(user_id,username,full_name,phone)
  values (
    new.id,
    v_username,
    trim(coalesce(new.raw_user_meta_data->>'full_name','')),
    trim(coalesce(new.raw_user_meta_data->>'phone',''))
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_customer_created on auth.users;
create trigger on_auth_customer_created
after insert on auth.users
for each row execute function public.handle_new_customer_user();

-- Backfill profiles for pre-existing non-admin/customer auth accounts if needed.
insert into public.customer_profiles(user_id,username,full_name,phone)
select
  u.id,
  'user-' || lower(substr(replace(u.id::text,'-',''),1,10)),
  coalesce(u.raw_user_meta_data->>'full_name',''),
  coalesce(u.raw_user_meta_data->>'phone','')
from auth.users u
where not exists(select 1 from public.customer_profiles p where p.user_id=u.id)
on conflict do nothing;

-- Resolve username to the Auth email for username/password sign-in.
-- The site accepts either username or email as the login identifier.
create or replace function public.email_for_customer_username(p_username text)
returns text
language sql
security definer
set search_path = public, auth
as $$
  select u.email
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  where lower(p.username)=lower(trim(p_username))
  limit 1;
$$;

revoke all on function public.email_for_customer_username(text) from public;
grant execute on function public.email_for_customer_username(text) to anon, authenticated;

drop policy if exists "Customers can read own profile" on public.customer_profiles;
create policy "Customers can read own profile"
on public.customer_profiles for select
to authenticated
using (user_id=auth.uid() or public.is_admin());

drop policy if exists "Customers can update own profile" on public.customer_profiles;
create policy "Customers can update own profile"
on public.customer_profiles for update
to authenticated
using (user_id=auth.uid())
with check (user_id=auth.uid());

-- Link orders to the authenticated customer.
alter table public.orders
  add column if not exists user_id uuid null references auth.users(id) on delete set null,
  add column if not exists cancelled_by_customer boolean not null default false,
  add column if not exists cancellation_reason text null,
  add column if not exists cancelled_at timestamptz null;

create index if not exists orders_user_id_idx on public.orders(user_id,created_at desc);

-- Rebuild order creation: new website orders require a customer account.
create or replace function public.create_catalog_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_address text,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_user_id uuid := auth.uid();
  v_accounts_enabled boolean := true;
begin
  select coalesce(customer_accounts_enabled,true)
    into v_accounts_enabled
  from public.store_settings where id=1;

  if v_accounts_enabled and v_user_id is null then
    raise exception 'Please sign in before placing an order';
  end if;
  if coalesce(trim(p_customer_name),'') = '' then
    raise exception 'Customer name is required';
  end if;
  if coalesce(trim(p_customer_phone),'') = '' then
    raise exception 'Customer phone is required';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one product';
  end if;

  v_order_number := 'ND-' || to_char(now(),'YYYYMMDD') || '-' ||
                    upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into public.orders (
    user_id,order_number,customer_name,customer_phone,customer_email,
    customer_address,notes,total_amount,status
  ) values (
    v_user_id,v_order_number,trim(p_customer_name),trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email,'')),''),
    nullif(trim(coalesce(p_customer_address,'')),''),
    nullif(trim(coalesce(p_notes,'')),''),
    0,'new'
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1,coalesce((v_item->>'quantity')::integer,1));

    select * into v_product
    from public.products
    where id=(v_item->>'product_id')::uuid and active=true;

    if not found then
      raise exception 'Invalid or inactive product';
    end if;

    insert into public.order_items(
      order_id,product_id,sku,product_name,unit_price,quantity,line_total
    ) values (
      v_order_id,v_product.id,v_product.sku,v_product.name_en,
      v_product.price,v_qty,v_product.price*v_qty
    );

    v_total := v_total+(v_product.price*v_qty);
  end loop;

  update public.orders set total_amount=v_total where id=v_order_id;

  return jsonb_build_object(
    'id',v_order_id,
    'order_number',v_order_number,
    'total_amount',v_total
  );
end;
$$;

revoke all on function public.create_catalog_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.create_catalog_order(text,text,text,text,text,jsonb) to authenticated;

-- Customer-controlled cancellation. Only New and Confirmed orders can be
-- cancelled online; once processing starts, the customer must contact the store.
create or replace function public.cancel_my_order(p_order_id uuid,p_reason text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_cancel_enabled boolean := true;
begin
  select coalesce(customer_cancellation_enabled,true)
    into v_cancel_enabled
  from public.store_settings where id=1;

  if not v_cancel_enabled then raise exception 'Customer cancellation is currently disabled'; end if;
  if auth.uid() is null then raise exception 'Please sign in'; end if;

  select * into v_order
  from public.orders
  where id=p_order_id and user_id=auth.uid()
  for update;

  if not found then raise exception 'Order not found'; end if;
  if v_order.status not in ('new','confirmed') then
    raise exception 'This order can no longer be cancelled online';
  end if;

  update public.orders
  set status='cancelled',
      cancelled_by_customer=true,
      cancellation_reason=nullif(trim(coalesce(p_reason,'')),''),
      cancelled_at=now()
  where id=p_order_id;

  return jsonb_build_object('ok',true,'order_number',v_order.order_number);
end;
$$;

revoke all on function public.cancel_my_order(uuid,text) from public;
grant execute on function public.cancel_my_order(uuid,text) to authenticated;

-- ---------------------------------------------------------
-- Security hardening now that customers also use Auth.
-- Old versions treated every authenticated user as an admin.
-- ---------------------------------------------------------

-- Products
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
on public.products for select
to anon,authenticated
using (active=true or public.is_admin());

drop policy if exists "Authenticated users can insert products" on public.products;
create policy "Admins can insert products" on public.products for insert to authenticated
with check (public.is_admin());
drop policy if exists "Authenticated users can update products" on public.products;
create policy "Admins can update products" on public.products for update to authenticated
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Authenticated users can delete products" on public.products;
create policy "Admins can delete products" on public.products for delete to authenticated
using (public.is_admin());

-- Settings
drop policy if exists "Authenticated users can update store settings" on public.store_settings;
create policy "Admins can update store settings" on public.store_settings for update to authenticated
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Authenticated users can insert store settings" on public.store_settings;
create policy "Admins can insert store settings" on public.store_settings for insert to authenticated
with check (public.is_admin());

-- Chatbot
drop policy if exists "Public can read active chatbot nodes" on public.chatbot_nodes;
create policy "Public can read active chatbot nodes" on public.chatbot_nodes for select to anon,authenticated
using (active=true or public.is_admin());
drop policy if exists "Authenticated users can insert chatbot nodes" on public.chatbot_nodes;
create policy "Admins can insert chatbot nodes" on public.chatbot_nodes for insert to authenticated with check (public.is_admin());
drop policy if exists "Authenticated users can update chatbot nodes" on public.chatbot_nodes;
create policy "Admins can update chatbot nodes" on public.chatbot_nodes for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Authenticated users can delete chatbot nodes" on public.chatbot_nodes;
create policy "Admins can delete chatbot nodes" on public.chatbot_nodes for delete to authenticated using (public.is_admin());

-- Analytics
drop policy if exists "Authenticated users can read analytics" on public.analytics_events;
create policy "Admins can read analytics" on public.analytics_events for select to authenticated using (public.is_admin());
drop policy if exists "Authenticated users can delete analytics" on public.analytics_events;
create policy "Admins can delete analytics" on public.analytics_events for delete to authenticated using (public.is_admin());

-- Orders: customers see only their own; admin sees all.
drop policy if exists "Authenticated users can read orders" on public.orders;
create policy "Customers read own orders and admins read all"
on public.orders for select to authenticated
using (user_id=auth.uid() or public.is_admin());

drop policy if exists "Authenticated users can update orders" on public.orders;
create policy "Admins can update orders"
on public.orders for update to authenticated
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Authenticated users can delete orders" on public.orders;
create policy "Admins can delete orders"
on public.orders for delete to authenticated
using (public.is_admin());

drop policy if exists "Authenticated users can read order items" on public.order_items;
create policy "Customers read own order items and admins read all"
on public.order_items for select to authenticated
using (
  public.is_admin()
  or exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid())
);

drop policy if exists "Authenticated users can delete order items" on public.order_items;
create policy "Admins can delete order items"
on public.order_items for delete to authenticated
using (public.is_admin());

-- Reviews: approved reviews are public; only admin can see pending/moderate.
drop policy if exists "Public can read approved product reviews" on public.product_reviews;
drop policy if exists "Authenticated can read product reviews" on public.product_reviews;
create policy "Approved product reviews public admin all"
on public.product_reviews for select to anon,authenticated
using (approved=true or public.is_admin());

drop policy if exists "Authenticated can moderate product reviews" on public.product_reviews;
create policy "Admins moderate product reviews"
on public.product_reviews for update to authenticated
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Authenticated can delete product reviews" on public.product_reviews;
create policy "Admins delete product reviews"
on public.product_reviews for delete to authenticated using (public.is_admin());

drop policy if exists "Public can read approved store reviews" on public.store_reviews;
drop policy if exists "Authenticated can read store reviews" on public.store_reviews;
create policy "Approved store reviews public admin all"
on public.store_reviews for select to anon,authenticated
using (approved=true or public.is_admin());

drop policy if exists "Authenticated can moderate store reviews" on public.store_reviews;
create policy "Admins moderate store reviews"
on public.store_reviews for update to authenticated
using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Authenticated can delete store reviews" on public.store_reviews;
create policy "Admins delete store reviews"
on public.store_reviews for delete to authenticated using (public.is_admin());

-- Storage writes are admin-only.
drop policy if exists "Authenticated users can upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects for insert to authenticated
with check (bucket_id='product-images' and public.is_admin());
drop policy if exists "Authenticated users can update product images" on storage.objects;
create policy "Admins update product images" on storage.objects for update to authenticated
using (bucket_id='product-images' and public.is_admin())
with check (bucket_id='product-images' and public.is_admin());
drop policy if exists "Authenticated users can delete product images" on storage.objects;
create policy "Admins delete product images" on storage.objects for delete to authenticated
using (bucket_id='product-images' and public.is_admin());

drop policy if exists "Authenticated users can upload branding images" on storage.objects;
create policy "Admins upload branding images" on storage.objects for insert to authenticated
with check (bucket_id='branding-images' and public.is_admin());
drop policy if exists "Authenticated users can update branding images" on storage.objects;
create policy "Admins update branding images" on storage.objects for update to authenticated
using (bucket_id='branding-images' and public.is_admin())
with check (bucket_id='branding-images' and public.is_admin());
drop policy if exists "Authenticated users can delete branding images" on storage.objects;
create policy "Admins delete branding images" on storage.objects for delete to authenticated
using (bucket_id='branding-images' and public.is_admin());

-- Admin registry itself is readable only to admins.
drop policy if exists "Admins read admin users" on public.admin_users;
create policy "Admins read admin users" on public.admin_users for select to authenticated using (public.is_admin());


-- =========================================================
-- V5.7: Customer account is mandatory for every order
-- =========================================================

-- Keep the legacy flag for upgrade compatibility, but permanently enable it.
update public.store_settings
set customer_accounts_enabled = true
where id = 1;

-- Rebuild the ordering RPC so guest checkout is impossible even if an older
-- browser/client attempts to call the function directly.
create or replace function public.create_catalog_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_address text,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'You must sign in or create an account before placing an order';
  end if;

  if coalesce(trim(p_customer_name),'') = '' then
    raise exception 'Customer name is required';
  end if;

  if coalesce(trim(p_customer_phone),'') = '' then
    raise exception 'Customer phone is required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one product';
  end if;

  v_order_number := 'ND-' || to_char(now(),'YYYYMMDD') || '-' ||
                    upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into public.orders (
    user_id,order_number,customer_name,customer_phone,customer_email,
    customer_address,notes,total_amount,status
  ) values (
    v_user_id,v_order_number,trim(p_customer_name),trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email,'')),''),
    nullif(trim(coalesce(p_customer_address,'')),''),
    nullif(trim(coalesce(p_notes,'')),''),
    0,'new'
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1,coalesce((v_item->>'quantity')::integer,1));

    select * into v_product
    from public.products
    where id=(v_item->>'product_id')::uuid
      and active=true;

    if not found then
      raise exception 'Invalid or inactive product';
    end if;

    insert into public.order_items(
      order_id,product_id,sku,product_name,unit_price,quantity,line_total
    ) values (
      v_order_id,v_product.id,v_product.sku,v_product.name_en,
      v_product.price,v_qty,v_product.price*v_qty
    );

    v_total := v_total+(v_product.price*v_qty);
  end loop;

  update public.orders
  set total_amount=v_total
  where id=v_order_id;

  return jsonb_build_object(
    'id',v_order_id,
    'order_number',v_order_number,
    'total_amount',v_total
  );
end;
$$;

revoke all on function public.create_catalog_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.create_catalog_order(text,text,text,text,text,jsonb) to authenticated;


-- =========================================================
-- V5.8: Admin customer directory and per-customer ordering access
-- =========================================================

alter table public.customer_profiles
  add column if not exists ordering_enabled boolean not null default true;

-- Admin can update customer profile administration fields.
drop policy if exists "Admins update customer profiles" on public.customer_profiles;
create policy "Admins update customer profiles"
on public.customer_profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Safe customer directory for Admin. Email stays protected in auth.users and is
-- exposed only through this admin-only function.
create or replace function public.admin_customer_directory()
returns table(
  user_id uuid,
  username text,
  full_name text,
  phone text,
  email text,
  created_at timestamptz,
  ordering_enabled boolean,
  order_count bigint,
  total_spent numeric,
  latest_order_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  select
    p.user_id,
    p.username,
    p.full_name,
    p.phone,
    coalesce(u.email,'')::text as email,
    p.created_at,
    p.ordering_enabled,
    count(o.id)::bigint as order_count,
    coalesce(sum(case when o.status <> 'cancelled' then o.total_amount else 0 end),0)::numeric as total_spent,
    max(o.created_at) as latest_order_at
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  left join public.orders o on o.user_id=p.user_id
  where not exists(select 1 from public.admin_users a where a.user_id=p.user_id)
    and not exists(
      select 1
      from public.store_settings ss
      where ss.id=1
        and coalesce(trim(ss.admin_notification_email),'') <> ''
        and lower(ss.admin_notification_email)=lower(coalesce(u.email,''))
    )
  group by p.user_id,p.username,p.full_name,p.phone,u.email,p.created_at,p.ordering_enabled
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_customer_directory() from public;
grant execute on function public.admin_customer_directory() to authenticated;

-- Rebuild order creation so disabled customers cannot place new orders.
create or replace function public.create_catalog_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_address text,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_user_id uuid := auth.uid();
  v_ordering_enabled boolean := true;
begin
  if v_user_id is null then
    raise exception 'You must sign in or create an account before placing an order';
  end if;

  select coalesce(p.ordering_enabled,true)
  into v_ordering_enabled
  from public.customer_profiles p
  where p.user_id=v_user_id;

  if not coalesce(v_ordering_enabled,true) then
    raise exception 'Ordering is disabled for this customer account. Please contact the store.';
  end if;

  if coalesce(trim(p_customer_name),'') = '' then
    raise exception 'Customer name is required';
  end if;

  if coalesce(trim(p_customer_phone),'') = '' then
    raise exception 'Customer phone is required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one product';
  end if;

  v_order_number := 'ND-' || to_char(now(),'YYYYMMDD') || '-' ||
                    upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into public.orders (
    user_id,order_number,customer_name,customer_phone,customer_email,
    customer_address,notes,total_amount,status
  ) values (
    v_user_id,v_order_number,trim(p_customer_name),trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email,'')),''),
    nullif(trim(coalesce(p_customer_address,'')),''),
    nullif(trim(coalesce(p_notes,'')),''),
    0,'new'
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1,coalesce((v_item->>'quantity')::integer,1));

    select * into v_product
    from public.products
    where id=(v_item->>'product_id')::uuid
      and active=true;

    if not found then
      raise exception 'Invalid or inactive product';
    end if;

    insert into public.order_items(
      order_id,product_id,sku,product_name,unit_price,quantity,line_total
    ) values (
      v_order_id,v_product.id,v_product.sku,v_product.name_en,
      v_product.price,v_qty,v_product.price*v_qty
    );

    v_total := v_total+(v_product.price*v_qty);
  end loop;

  update public.orders
  set total_amount=v_total
  where id=v_order_id;

  return jsonb_build_object(
    'id',v_order_id,
    'order_number',v_order_number,
    'total_amount',v_total
  );
end;
$$;

revoke all on function public.create_catalog_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.create_catalog_order(text,text,text,text,text,jsonb) to authenticated;


-- =========================================================
-- V5.8.1: Account reliability/security fixes
-- =========================================================

-- Preserve the original Admin during upgrade.
-- Customer accounts were introduced after the original Admin account, so if
-- no explicit admin has been registered yet, bootstrap the oldest Auth user.
insert into public.admin_users(user_id)
select u.id
from auth.users u
where not exists (select 1 from public.admin_users)
order by u.created_at asc
limit 1
on conflict (user_id) do nothing;

-- Also explicitly register the configured notification email as an Admin
-- whenever it matches an existing Auth user.
insert into public.admin_users(user_id)
select u.id
from auth.users u
join public.store_settings s
  on s.id=1
 and coalesce(trim(s.admin_notification_email),'') <> ''
 and lower(u.email)=lower(s.admin_notification_email)
on conflict (user_id) do nothing;

-- Customers should not be able to change administration-only fields such as
-- ordering_enabled through a direct API request.
drop policy if exists "Customers can update own profile" on public.customer_profiles;

-- Admin remains able to manage customer profile administration fields.
drop policy if exists "Admins update customer profiles" on public.customer_profiles;
create policy "Admins update customer profiles"
on public.customer_profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Friendly username availability validation used before Supabase Auth signup.
create or replace function public.customer_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    lower(trim(coalesce(p_username,''))) ~ '^[a-z0-9._-]{3,30}$'
    and not exists(
      select 1
      from public.customer_profiles p
      where lower(p.username)=lower(trim(p_username))
    );
$$;

revoke all on function public.customer_username_available(text) from public;
grant execute on function public.customer_username_available(text) to anon, authenticated;

-- Ensure username lookup stays case-insensitive and avoids accidental whitespace.
create unique index if not exists customer_profiles_username_lower_idx
on public.customer_profiles(lower(username));

create or replace function public.email_for_customer_username(p_username text)
returns text
language sql
security definer
set search_path = public, auth
as $$
  select u.email
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  where lower(trim(p.username))=lower(trim(p_username))
  limit 1;
$$;

revoke all on function public.email_for_customer_username(text) from public;
grant execute on function public.email_for_customer_username(text) to anon, authenticated;


-- =========================================================
-- V5.9: Email-free customer accounts using Supabase phone/password
-- =========================================================
-- Admin continues to use the existing email/password Supabase Auth account.
-- New customers use: username + mobile number + password.
-- Existing pre-V5.9 customer accounts remain compatible through the legacy
-- username -> email login fallback in the frontend.

-- Check whether a normalized mobile number is already attached to a customer.
create or replace function public.customer_phone_available(p_phone text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    trim(coalesce(p_phone,'')) ~ '^\+[0-9]{10,15}$'
    and not exists(
      select 1 from public.customer_profiles p
      where regexp_replace(coalesce(p.phone,''),'[^0-9+]','','g') =
            regexp_replace(trim(p_phone),'[^0-9+]','','g')
    )
    and not exists(
      select 1 from auth.users u
      where coalesce(u.phone,'') = trim(p_phone)
    );
$$;

revoke all on function public.customer_phone_available(text) from public;
grant execute on function public.customer_phone_available(text) to anon, authenticated;

-- Resolve a username to its Supabase Auth phone identity.
-- This is used by the customer login form; passwords are still validated only
-- by Supabase Auth and are never exposed to the application.
create or replace function public.phone_for_customer_username(p_username text)
returns text
language sql
security definer
set search_path = public, auth
as $$
  select u.phone
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  where lower(trim(p.username))=lower(trim(p_username))
    and coalesce(u.phone,'') <> ''
  limit 1;
$$;

revoke all on function public.phone_for_customer_username(text) from public;
grant execute on function public.phone_for_customer_username(text) to anon, authenticated;

-- Refresh the Admin customer directory. New phone-based accounts have no
-- customer email; legacy accounts continue to show their existing email.
drop function if exists public.admin_customer_directory();

create function public.admin_customer_directory()
returns table(
  user_id uuid,
  username text,
  full_name text,
  phone text,
  email text,
  created_at timestamptz,
  ordering_enabled boolean,
  order_count bigint,
  total_spent numeric,
  latest_order_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  select
    p.user_id,
    p.username,
    p.full_name,
    coalesce(nullif(p.phone,''),u.phone,'')::text as phone,
    coalesce(u.email,'')::text as email,
    p.created_at,
    p.ordering_enabled,
    count(o.id)::bigint as order_count,
    coalesce(sum(case when o.status <> 'cancelled' then o.total_amount else 0 end),0)::numeric as total_spent,
    max(o.created_at) as latest_order_at
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  left join public.orders o on o.user_id=p.user_id
  where not exists(select 1 from public.admin_users a where a.user_id=p.user_id)
  group by p.user_id,p.username,p.full_name,p.phone,u.phone,u.email,p.created_at,p.ordering_enabled
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_customer_directory() from public;
grant execute on function public.admin_customer_directory() to authenticated;

-- Normalize the customer profile trigger so phone-based signups are stored
-- correctly even though there is no email address.
create or replace function public.handle_new_customer_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_full_name text;
  v_phone text;
begin
  v_username := lower(trim(coalesce(new.raw_user_meta_data->>'username','')));
  v_full_name := trim(coalesce(new.raw_user_meta_data->>'full_name',''));
  v_phone := trim(coalesce(new.phone,new.raw_user_meta_data->>'phone',''));

  -- Admin/email users should not become customer profiles unless the signup
  -- explicitly supplied a customer username.
  if v_username = '' then
    return new;
  end if;

  insert into public.customer_profiles(user_id,username,full_name,phone)
  values(new.id,v_username,v_full_name,v_phone)
  on conflict (user_id) do update
  set username=excluded.username,
      full_name=excluded.full_name,
      phone=excluded.phone;

  return new;
end;
$$;

drop trigger if exists on_auth_customer_created on auth.users;
create trigger on_auth_customer_created
after insert on auth.users
for each row execute procedure public.handle_new_customer_user();

-- Orders remain account-linked and customer email stays nullable/empty for
-- phone-based customer accounts.


-- =========================================================
-- V5.10: Username/password customer accounts, optional phone/email
-- =========================================================
-- New customers are created server-side by the Cloudflare Worker.
-- Customer-facing identity is username + password.
-- Phone and contact email are optional profile fields.
-- Admin keeps the original Supabase email/password login.

alter table public.customer_profiles
  add column if not exists contact_email text;

-- Normalize blank optional values.
update public.customer_profiles
set contact_email = null
where trim(coalesce(contact_email,'')) = '';

-- Optional contact-email validation.
alter table public.customer_profiles
  drop constraint if exists customer_profiles_contact_email_check;

alter table public.customer_profiles
  add constraint customer_profiles_contact_email_check
  check (
    contact_email is null
    or contact_email = ''
    or contact_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  );

-- V5.10 profile trigger. The Worker also performs an explicit profile upsert,
-- so account creation remains robust if an older project has trigger drift.
create or replace function public.handle_new_customer_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_full_name text;
  v_phone text;
  v_contact_email text;
begin
  v_username := lower(trim(coalesce(new.raw_user_meta_data->>'username','')));
  v_full_name := trim(coalesce(new.raw_user_meta_data->>'full_name',''));
  v_phone := trim(coalesce(new.raw_user_meta_data->>'phone',''));
  v_contact_email := lower(trim(coalesce(new.raw_user_meta_data->>'contact_email','')));

  if v_username = '' then
    return new;
  end if;

  insert into public.customer_profiles(
    user_id,username,full_name,phone,contact_email
  )
  values(
    new.id,
    v_username,
    v_full_name,
    v_phone,
    nullif(v_contact_email,'')
  )
  on conflict (user_id) do update
  set username=excluded.username,
      full_name=excluded.full_name,
      phone=excluded.phone,
      contact_email=excluded.contact_email;

  return new;
end;
$$;

drop trigger if exists on_auth_customer_created on auth.users;
create trigger on_auth_customer_created
after insert on auth.users
for each row execute procedure public.handle_new_customer_user();

-- Admin customer directory must never display V5.10's private internal Auth
-- identifier. It returns only the optional customer-provided contact email.
drop function if exists public.admin_customer_directory();

create function public.admin_customer_directory()
returns table(
  user_id uuid,
  username text,
  full_name text,
  phone text,
  email text,
  created_at timestamptz,
  ordering_enabled boolean,
  order_count bigint,
  total_spent numeric,
  latest_order_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  select
    p.user_id,
    p.username,
    p.full_name,
    coalesce(p.phone,'')::text as phone,
    coalesce(p.contact_email,'')::text as email,
    p.created_at,
    p.ordering_enabled,
    count(o.id)::bigint as order_count,
    coalesce(sum(case when o.status <> 'cancelled' then o.total_amount else 0 end),0)::numeric as total_spent,
    max(o.created_at) as latest_order_at
  from public.customer_profiles p
  left join public.orders o on o.user_id=p.user_id
  where not exists(select 1 from public.admin_users a where a.user_id=p.user_id)
  group by p.user_id,p.username,p.full_name,p.phone,p.contact_email,p.created_at,p.ordering_enabled
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_customer_directory() from public;
grant execute on function public.admin_customer_directory() to authenticated;

-- V5.10 no longer needs phone authentication for new customers.
-- The V5.9 functions may remain for backward compatibility, but the new UI
-- does not call customer_phone_available or phone_for_customer_username.


-- =========================================================
-- V5.11: Admin customer-account management
-- =========================================================

alter table public.customer_profiles
  add column if not exists login_enabled boolean not null default true;

update public.customer_profiles
set login_enabled=true
where login_enabled is null;

-- Rebuild the Admin customer directory with login state and last sign-in.
drop function if exists public.admin_customer_directory();

create function public.admin_customer_directory()
returns table(
  user_id uuid,
  username text,
  full_name text,
  phone text,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  ordering_enabled boolean,
  login_enabled boolean,
  order_count bigint,
  total_spent numeric,
  latest_order_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  select
    p.user_id,
    p.username,
    p.full_name,
    coalesce(p.phone,'')::text,
    coalesce(p.contact_email,'')::text,
    p.created_at,
    u.last_sign_in_at,
    p.ordering_enabled,
    p.login_enabled,
    count(o.id)::bigint,
    coalesce(sum(case when o.status <> 'cancelled' then o.total_amount else 0 end),0)::numeric,
    max(o.created_at)
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  left join public.orders o on o.user_id=p.user_id
  where not exists(select 1 from public.admin_users a where a.user_id=p.user_id)
  group by
    p.user_id,p.username,p.full_name,p.phone,p.contact_email,p.created_at,
    u.last_sign_in_at,p.ordering_enabled,p.login_enabled
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_customer_directory() from public;
grant execute on function public.admin_customer_directory() to authenticated;

-- Ensure only admins can update customer profile management flags/data.
drop policy if exists "Customers can update own profile" on public.customer_profiles;

drop policy if exists "Admins can update customer profiles" on public.customer_profiles;
create policy "Admins can update customer profiles"
on public.customer_profiles
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

NOTIFY pgrst, 'reload schema';
