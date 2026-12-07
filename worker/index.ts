type Env = {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_API_VERSION?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  RESEND_API_KEY?: string;
  ADMIN_EMAIL?: string;
  ORDER_FROM_EMAIL?: string;
};

function faq(text: string) {
  const q = (text || "").toLowerCase();
  if (/(price|cost|سعر|الاسعار|الأسعار|كام)/.test(q))
    return "Prices are shown on each product page. Send the product code (SKU) if you need help.";
  if (/(delivery|shipping|توصيل|شحن)/.test(q))
    return "Delivery availability and fees depend on your location. Please send your city and product code.";
  if (/(custom|customize|تفصيل|مقاس|تخصيص)/.test(q))
    return "Many handmade items can be customized. Please send the product code and requested changes.";
  if (/(return|exchange|refund|استرجاع|استبدال)/.test(q))
    return "Returns and exchanges depend on item condition and customization. Please send your order details.";
  return "I can help with prices, delivery, customization, and returns. Please send the product code or your question.";
}

async function telegramWebhook(req: Request, env: Env) {
  if (!env.TELEGRAM_BOT_TOKEN) return new Response("Telegram not configured", { status: 500 });
  if (env.TELEGRAM_WEBHOOK_SECRET) {
    const secret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (secret !== env.TELEGRAM_WEBHOOK_SECRET) return new Response("Unauthorized", { status: 401 });
  }
  const update:any = await req.json();
  const message = update.message;
  if (!message?.chat?.id) return new Response("ok");
  const answer = faq(message.text || "");
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: message.chat.id, text: answer })
  });
  return new Response("ok");
}

async function whatsappVerify(url: URL, env: Env) {
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token === env.WHATSAPP_VERIFY_TOKEN) return new Response(challenge || "");
  return new Response("Verification failed", { status: 403 });
}

async function whatsappWebhook(req: Request, env: Env) {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) return new Response("WhatsApp not configured", { status: 500 });
  const body:any = await req.json();
  const msg = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!msg?.from) return new Response("ok");
  const text = msg?.text?.body || "";
  const answer = faq(text);
  const version = env.WHATSAPP_API_VERSION || "v23.0";
  await fetch(`https://graph.facebook.com/${version}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${env.WHATSAPP_TOKEN}`
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: msg.from,
      type: "text",
      text: { body: answer }
    })
  });
  return new Response("ok");
}


function normalizeCustomerUsername(value: unknown) {
  const username = String(value || "").trim().toLowerCase();
  return /^[a-z0-9._-]{3,30}$/.test(username) ? username : "";
}

function normalizeOptionalPhone(value: unknown) {
  const raw=String(value||"").trim().replace(/[\s()-]/g,"");
  if(!raw)return "";
  if(raw.startsWith("+"))return "+"+raw.slice(1).replace(/\D/g,"");
  if(raw.startsWith("00"))return "+"+raw.slice(2).replace(/\D/g,"");
  const digits=raw.replace(/\D/g,"");
  if(/^01\d{9}$/.test(digits))return "+20"+digits.slice(1);
  if(/^20\d{10}$/.test(digits))return "+"+digits;
  return "+"+digits;
}

function internalCustomerEmail(username: string) {
  // Internal Supabase Auth identifier only. It is never a customer email address
  // and the .invalid domain can never receive mail.
  return `${username}@customer.nodo.invalid`;
}

function jsonError(message: string, status = 400) {
  return Response.json({ ok:false, error:message }, { status });
}

function serviceHeaders(env: Env, extra: Record<string,string> = {}) {
  return {
    "apikey": env.SUPABASE_SERVICE_ROLE_KEY || "",
    "authorization": `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY || ""}`,
    "content-type":"application/json",
    ...extra
  };
}

async function customerSignup(req: Request, env: Env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
    return jsonError("Account service is not configured.", 500);

  const body:any = await req.json().catch(()=>({}));
  const username = normalizeCustomerUsername(body?.username);
  const password = String(body?.password || "");
  const fullName = String(body?.full_name || "").trim();
  const phone = String(body?.phone || "").trim();
  const contactEmail = String(body?.email || "").trim().toLowerCase();

  if (!username) return jsonError("Username must be 3–30 characters using letters, numbers, dot, underscore or hyphen.");
  if (!fullName) return jsonError("Full name is required.");
  if (password.length < 6) return jsonError("Password must be at least 6 characters.");
  if (phone && !/^\+[0-9]{10,15}$/.test(phone)) return jsonError("Invalid mobile number.");
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) return jsonError("Invalid email address.");

  // Username is the customer-facing identifier. Check before creating Auth user.
  const profileRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/customer_profiles?username=ilike.${encodeURIComponent(username)}&select=user_id&limit=1`,
    { headers: serviceHeaders(env) }
  );
  if (!profileRes.ok) return jsonError("Could not validate username.", 500);
  const existing:any[] = await profileRes.json();
  if (existing.length) return jsonError("This username is already in use.", 409);

  const authEmail = internalCustomerEmail(username);
  const createRes = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users`, {
    method:"POST",
    headers:serviceHeaders(env),
    body:JSON.stringify({
      email:authEmail,
      password,
      email_confirm:true,
      user_metadata:{
        customer_account:true,
        username,
        full_name:fullName,
        phone,
        contact_email:contactEmail
      }
    })
  });

  const created:any = await createRes.json().catch(()=>({}));
  if (!createRes.ok) {
    const msg = String(created?.msg || created?.message || created?.error_description || "Could not create account.");
    if (/already|registered|exists/i.test(msg)) return jsonError("This username is already in use.", 409);
    return jsonError(msg, createRes.status >= 500 ? 500 : 400);
  }

  const userId = created?.id || created?.user?.id;
  if (!userId) return jsonError("Account was created but the user ID was not returned.", 500);

  // Explicit upsert makes signup robust even if the Auth trigger was not installed yet.
  const profileUpsert = await fetch(`${env.SUPABASE_URL}/rest/v1/customer_profiles?on_conflict=user_id`, {
    method:"POST",
    headers:serviceHeaders(env, {"prefer":"resolution=merge-duplicates,return=minimal"}),
    body:JSON.stringify({
      user_id:userId,
      username,
      full_name:fullName,
      phone,
      contact_email:contactEmail || null,
      ordering_enabled:true,
      login_enabled:true
    })
  });

  if (!profileUpsert.ok) {
    // Avoid leaving a half-created customer if the profile could not be stored.
    await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method:"DELETE",
      headers:serviceHeaders(env)
    }).catch(()=>{});
    const detail = await profileUpsert.text().catch(()=>"");
    return jsonError(detail || "Could not create customer profile.", 500);
  }

  // Sign the newly-created account in without email/SMS confirmation.
  const tokenRes = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method:"POST",
    headers:serviceHeaders(env),
    body:JSON.stringify({email:authEmail,password})
  });
  const token:any = await tokenRes.json().catch(()=>({}));
  if (!tokenRes.ok) return Response.json({ok:true,created:true});

  return Response.json({
    ok:true,
    created:true,
    access_token:token.access_token,
    refresh_token:token.refresh_token,
    expires_in:token.expires_in
  });
}

async function customerLogin(req: Request, env: Env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
    return jsonError("Account service is not configured.", 500);

  const body:any = await req.json().catch(()=>({}));
  const username = normalizeCustomerUsername(body?.username);
  const password = String(body?.password || "");
  if (!username || !password) return jsonError("Incorrect username or password.", 401);

  // Resolve the profile server-side. This supports V5.10 internal-email accounts
  // and older customer accounts without exposing email/phone lookup RPCs.
  const profileRes = await fetch(
    `${env.SUPABASE_URL}/rest/v1/customer_profiles?username=ilike.${encodeURIComponent(username)}&select=user_id,login_enabled&limit=1`,
    {headers:serviceHeaders(env)}
  );
  if (!profileRes.ok) return jsonError("Could not check account.", 500);
  const profiles:any[] = await profileRes.json();
  const profile = profiles?.[0];
  if (!profile || profile.login_enabled === false)
    return jsonError("Incorrect username or password.", 401);

  const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(profile.user_id)}`,{
    headers:serviceHeaders(env)
  });
  const user:any = await userRes.json().catch(()=>({}));
  if (!userRes.ok) return jsonError("Incorrect username or password.", 401);

  const credential:any = {};
  if (user.email) credential.email = user.email;
  else if (user.phone) credential.phone = user.phone;
  else return jsonError("Incorrect username or password.", 401);
  credential.password = password;

  const tokenRes = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method:"POST",
    headers:serviceHeaders(env),
    body:JSON.stringify(credential)
  });
  const token:any = await tokenRes.json().catch(()=>({}));

  if (!tokenRes.ok || !token?.access_token || !token?.refresh_token)
    return jsonError("Incorrect username or password.", 401);

  return Response.json({
    ok:true,
    access_token:token.access_token,
    refresh_token:token.refresh_token,
    expires_in:token.expires_in
  });
}

async function requireAdmin(req: Request, env: Env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
    return {ok:false as const,response:jsonError("Account service is not configured.",500)};

  const auth = req.headers.get("authorization") || "";
  if (!auth.toLowerCase().startsWith("bearer "))
    return {ok:false as const,response:jsonError("Admin authentication required.",401)};

  const rpc = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/is_admin`,{
    method:"POST",
    headers:{
      "apikey":env.SUPABASE_SERVICE_ROLE_KEY,
      "authorization":auth,
      "content-type":"application/json"
    },
    body:"{}"
  });
  const allowed = await rpc.json().catch(()=>false);
  if (!rpc.ok || allowed !== true)
    return {ok:false as const,response:jsonError("Admin access required.",403)};
  return {ok:true as const};
}

async function getAuthUser(userId:string, env:Env){
  const res=await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`,{
    headers:serviceHeaders(env)
  });
  const data:any=await res.json().catch(()=>({}));
  return {res,data};
}

async function adminCustomerUpdate(req:Request, env:Env){
  const gate=await requireAdmin(req,env);
  if(!gate.ok)return gate.response;

  const body:any=await req.json().catch(()=>({}));
  const userId=String(body?.user_id||"");
  const username=normalizeCustomerUsername(body?.username);
  const fullName=String(body?.full_name||"").trim();
  const phone=normalizeOptionalPhone(body?.phone);
  const contactEmail=String(body?.email||"").trim().toLowerCase();
  const orderingEnabled=body?.ordering_enabled!==false;
  const loginEnabled=body?.login_enabled!==false;

  if(!userId)return jsonError("Missing customer ID.");
  if(!username)return jsonError("Invalid username.");
  if(!fullName)return jsonError("Full name is required.");
  if(phone&&!/^\+[0-9]{10,15}$/.test(phone))return jsonError("Invalid mobile number.");
  if(contactEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))return jsonError("Invalid email address.");

  const dupRes=await fetch(
    `${env.SUPABASE_URL}/rest/v1/customer_profiles?username=ilike.${encodeURIComponent(username)}&user_id=neq.${encodeURIComponent(userId)}&select=user_id&limit=1`,
    {headers:serviceHeaders(env)}
  );
  const dup:any[]=await dupRes.json().catch(()=>[]);
  if(!dupRes.ok)return jsonError("Could not validate username.",500);
  if(dup.length)return jsonError("This username is already used by another account.",409);

  const oldProfileRes=await fetch(
    `${env.SUPABASE_URL}/rest/v1/customer_profiles?user_id=eq.${encodeURIComponent(userId)}&select=username&limit=1`,
    {headers:serviceHeaders(env)}
  );
  const oldProfiles:any[]=await oldProfileRes.json().catch(()=>[]);
  const oldUsername=oldProfiles?.[0]?.username||"";
  if(!oldUsername)return jsonError("Customer profile not found.",404);

  const {res:userRes,data:user}=await getAuthUser(userId,env);
  if(!userRes.ok)return jsonError("Auth account not found.",404);

  // V5.10+ customer Auth identifiers track username internally. Change it only
  // for those internal .invalid identities; legacy email/phone accounts are left intact.
  if(username!==oldUsername && String(user.email||"").endsWith("@customer.nodo.invalid")){
    const authUpdate=await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`,{
      method:"PUT",
      headers:serviceHeaders(env),
      body:JSON.stringify({
        email:internalCustomerEmail(username),
        email_confirm:true,
        user_metadata:{
          ...(user.user_metadata||{}),
          username,
          full_name:fullName,
          phone,
          contact_email:contactEmail
        }
      })
    });
    if(!authUpdate.ok){
      const e:any=await authUpdate.json().catch(()=>({}));
      return jsonError(String(e?.msg||e?.message||"Could not update Auth username."),400);
    }
  }else{
    await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`,{
      method:"PUT",
      headers:serviceHeaders(env),
      body:JSON.stringify({
        user_metadata:{
          ...(user.user_metadata||{}),
          username,
          full_name:fullName,
          phone,
          contact_email:contactEmail
        }
      })
    }).catch(()=>{});
  }

  const update=await fetch(`${env.SUPABASE_URL}/rest/v1/customer_profiles?user_id=eq.${encodeURIComponent(userId)}`,{
    method:"PATCH",
    headers:serviceHeaders(env,{"prefer":"return=minimal"}),
    body:JSON.stringify({
      username,
      full_name:fullName,
      phone,
      contact_email:contactEmail||null,
      ordering_enabled:orderingEnabled,
      login_enabled:loginEnabled
    })
  });
  if(!update.ok)return jsonError((await update.text().catch(()=>""))||"Could not update customer.",500);
  return Response.json({ok:true});
}

async function adminCustomerResetPassword(req:Request, env:Env){
  const gate=await requireAdmin(req,env);
  if(!gate.ok)return gate.response;
  const body:any=await req.json().catch(()=>({}));
  const userId=String(body?.user_id||"");
  const password=String(body?.password||"");
  if(!userId)return jsonError("Missing customer ID.");
  if(password.length<6)return jsonError("Password must be at least 6 characters.");

  const res=await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`,{
    method:"PUT",
    headers:serviceHeaders(env),
    body:JSON.stringify({password})
  });
  const data:any=await res.json().catch(()=>({}));
  if(!res.ok)return jsonError(String(data?.msg||data?.message||"Could not reset password."),400);
  return Response.json({ok:true});
}

async function adminCustomerDelete(req:Request, env:Env){
  const gate=await requireAdmin(req,env);
  if(!gate.ok)return gate.response;
  const body:any=await req.json().catch(()=>({}));
  const userId=String(body?.user_id||"");
  const preserveOrders=body?.preserve_orders!==false;
  if(!userId)return jsonError("Missing customer ID.");

  if(preserveOrders){
    const detach=await fetch(`${env.SUPABASE_URL}/rest/v1/orders?user_id=eq.${encodeURIComponent(userId)}`,{
      method:"PATCH",
      headers:serviceHeaders(env,{"prefer":"return=minimal"}),
      body:JSON.stringify({user_id:null})
    });
    if(!detach.ok)return jsonError("Could not preserve the customer's order history.",500);
  }

  const del=await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`,{
    method:"DELETE",
    headers:serviceHeaders(env)
  });
  const data:any=await del.json().catch(()=>({}));
  if(!del.ok)return jsonError(String(data?.msg||data?.message||"Could not delete customer account."),400);
  return Response.json({ok:true,preserved_orders:preserveOrders});
}

async function adminCustomerMerge(req:Request, env:Env){
  const gate=await requireAdmin(req,env);
  if(!gate.ok)return gate.response;
  const body:any=await req.json().catch(()=>({}));
  const sourceId=String(body?.source_user_id||"");
  const targetId=String(body?.target_user_id||"");
  if(!sourceId||!targetId)return jsonError("Select both source and target accounts.");
  if(sourceId===targetId)return jsonError("Source and target must be different accounts.");

  const sourceProfileRes=await fetch(`${env.SUPABASE_URL}/rest/v1/customer_profiles?user_id=eq.${encodeURIComponent(sourceId)}&select=*&limit=1`,{headers:serviceHeaders(env)});
  const targetProfileRes=await fetch(`${env.SUPABASE_URL}/rest/v1/customer_profiles?user_id=eq.${encodeURIComponent(targetId)}&select=*&limit=1`,{headers:serviceHeaders(env)});
  const sources:any[]=await sourceProfileRes.json().catch(()=>[]);
  const targets:any[]=await targetProfileRes.json().catch(()=>[]);
  const source=sources?.[0], target=targets?.[0];
  if(!source||!target)return jsonError("One of the selected customer accounts no longer exists.",404);

  // Transfer all linked orders to the account the admin decided to keep.
  const move=await fetch(`${env.SUPABASE_URL}/rest/v1/orders?user_id=eq.${encodeURIComponent(sourceId)}`,{
    method:"PATCH",
    headers:serviceHeaders(env,{"prefer":"return=minimal"}),
    body:JSON.stringify({user_id:targetId})
  });
  if(!move.ok)return jsonError("Could not transfer orders to the retained account.",500);

  // Fill missing optional contact data on the retained profile.
  const patch:any={};
  if(!target.phone&&source.phone)patch.phone=source.phone;
  if(!target.contact_email&&source.contact_email)patch.contact_email=source.contact_email;
  if(Object.keys(patch).length){
    await fetch(`${env.SUPABASE_URL}/rest/v1/customer_profiles?user_id=eq.${encodeURIComponent(targetId)}`,{
      method:"PATCH",headers:serviceHeaders(env,{"prefer":"return=minimal"}),body:JSON.stringify(patch)
    }).catch(()=>{});
  }

  const del=await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(sourceId)}`,{
    method:"DELETE",headers:serviceHeaders(env)
  });
  if(!del.ok)return jsonError("Orders were transferred, but the duplicate Auth account could not be removed. Retry deletion from Admin.",500);

  return Response.json({ok:true});
}


async function orderNotify(req: Request, env: Env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ ok: false, skipped: "Supabase server credentials not configured" }, { status: 200 });
  }

  const body:any = await req.json();
  const orderId = body?.order_id;
  if (!orderId) return Response.json({ ok:false, error:"Missing order_id" }, { status:400 });

  const headers = {
    "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
    "authorization": `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
  };

  const orderRes = await fetch(`${env.SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&select=*`, { headers });
  const orders:any[] = await orderRes.json();
  const order = orders?.[0];
  if (!order) return Response.json({ok:false,error:"Order not found"},{status:404});

  const itemsRes = await fetch(`${env.SUPABASE_URL}/rest/v1/order_items?order_id=eq.${encodeURIComponent(orderId)}&select=*`, { headers });
  const items:any[] = await itemsRes.json();

  const settingsRes = await fetch(`${env.SUPABASE_URL}/rest/v1/store_settings?id=eq.1&select=admin_notification_email`, { headers });
  const settings:any[] = await settingsRes.json();
  const adminEmail = settings?.[0]?.admin_notification_email || "";

  if (!env.RESEND_API_KEY || !adminEmail || !env.ORDER_FROM_EMAIL) {
    return Response.json({ ok:true, email_sent:false, reason:"Email service not configured" });
  }

  const lines = items.map(i => `${i.product_name} (${i.sku}) x ${i.quantity} = ${i.line_total}`).join("\n");
  const text = [
    `New Nodo-Store order: ${order.order_number}`,
    ``,
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Email: ${order.customer_email || "-"}`,
    `Address: ${order.customer_address || "-"}`,
    ``,
    `Items:`,
    lines,
    ``,
    `Total: ${order.total_amount}`,
    `Notes: ${order.notes || "-"}`
  ].join("\n");

  const emailRes = await fetch("https://api.resend.com/emails", {
    method:"POST",
    headers:{
      "authorization":`Bearer ${env.RESEND_API_KEY}`,
      "content-type":"application/json"
    },
    body:JSON.stringify({
      from: env.ORDER_FROM_EMAIL,
      to: [adminEmail],
      subject: `New order ${order.order_number}`,
      text
    })
  });

  return Response.json({ok:emailRes.ok,email_sent:emailRes.ok});
}


async function orderCancelNotify(req: Request, env: Env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ ok:false, skipped:"Supabase server credentials not configured" }, { status:200 });
  }

  const body:any = await req.json();
  const orderId = body?.order_id;
  if (!orderId) return Response.json({ok:false,error:"Missing order_id"},{status:400});

  const headers = {
    "apikey": env.SUPABASE_SERVICE_ROLE_KEY,
    "authorization": `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
  };

  const orderRes = await fetch(`${env.SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&select=*`, { headers });
  const orders:any[] = await orderRes.json();
  const order = orders?.[0];
  if (!order) return Response.json({ok:false,error:"Order not found"},{status:404});

  const settingsRes = await fetch(`${env.SUPABASE_URL}/rest/v1/store_settings?id=eq.1&select=admin_notification_email`, { headers });
  const settings:any[] = await settingsRes.json();
  const adminEmail = settings?.[0]?.admin_notification_email || "";

  if (!env.RESEND_API_KEY || !adminEmail || !env.ORDER_FROM_EMAIL) {
    return Response.json({ok:true,email_sent:false,reason:"Email service not configured"});
  }

  const text = [
    `Customer cancelled Nodo-Store order: ${order.order_number}`,
    ``,
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Email: ${order.customer_email || "-"}`,
    `Total: ${order.total_amount}`,
    `Status: ${order.status}`,
    `Cancellation reason: ${order.cancellation_reason || "Not provided"}`,
    `Cancelled at: ${order.cancelled_at || "-"}`
  ].join("\n");

  const emailRes = await fetch("https://api.resend.com/emails", {
    method:"POST",
    headers:{
      "authorization":`Bearer ${env.RESEND_API_KEY}`,
      "content-type":"application/json"
    },
    body:JSON.stringify({
      from:env.ORDER_FROM_EMAIL,
      to:[adminEmail],
      subject:`Order cancelled ${order.order_number}`,
      text
    })
  });

  return Response.json({ok:emailRes.ok,email_sent:emailRes.ok});
}

export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);

    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, service: "catalog-api" });
    }

    if (url.pathname === "/api/chat" && req.method === "POST") {
      const { message }:any = await req.json();
      return Response.json({ answer: faq(message || "") });
    }

    if (url.pathname === "/api/customer-signup" && req.method === "POST")
      return customerSignup(req, env);

    if (url.pathname === "/api/customer-login" && req.method === "POST")
      return customerLogin(req, env);

    if (url.pathname === "/api/admin/customer-update" && req.method === "POST")
      return adminCustomerUpdate(req, env);

    if (url.pathname === "/api/admin/customer-reset-password" && req.method === "POST")
      return adminCustomerResetPassword(req, env);

    if (url.pathname === "/api/admin/customer-delete" && req.method === "POST")
      return adminCustomerDelete(req, env);

    if (url.pathname === "/api/admin/customer-merge" && req.method === "POST")
      return adminCustomerMerge(req, env);

    if (url.pathname === "/api/order-notify" && req.method === "POST")
      return orderNotify(req, env);

    if (url.pathname === "/api/order-cancel-notify" && req.method === "POST")
      return orderCancelNotify(req, env);

    if (url.pathname === "/api/telegram/webhook" && req.method === "POST")
      return telegramWebhook(req, env);

    if (url.pathname === "/api/whatsapp/webhook" && req.method === "GET")
      return whatsappVerify(url, env);

    if (url.pathname === "/api/whatsapp/webhook" && req.method === "POST")
      return whatsappWebhook(req, env);

    return new Response("Not found", { status: 404 });
  }
};
