
import { FormEvent, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { fallbackSettings } from "../lib/settings";
import type { Product, StoreSettings, ChatbotNode, AnalyticsEvent, Order, OrderItem, ProductReview, StoreReview, AdminCustomer } from "../lib/types";

const emptyProduct:any={sku:"",name_en:"",name_ar:"",category:"pearls",price:0,description_en:"",description_ar:"",image_url:"",active:true,featured:false};
const emptyNode:any={parent_id:null,sort_order:0,title_en:"",title_ar:"",answer_en:"",answer_ar:"",keywords_en:"",keywords_ar:"",active:true};

export default function Admin(){
  const [session,setSession]=useState<any>(null);
  const [adminAllowed,setAdminAllowed]=useState<boolean|null>(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [msg,setMsg]=useState("");
  const [tab,setTab]=useState<"content"|"theme"|"products"|"reviews"|"chatbot"|"analytics"|"orders"|"customers"|"maintenance">("content");
  const [settings,setSettings]=useState<StoreSettings>(fallbackSettings);
  const [products,setProducts]=useState<Product[]>([]);
  const [form,setForm]=useState<any>(emptyProduct);
  const [editId,setEditId]=useState<string|null>(null);
  const [nodes,setNodes]=useState<ChatbotNode[]>([]);
  const [node,setNode]=useState<any>(emptyNode);
  const [editNode,setEditNode]=useState<string|null>(null);
  const [uploading,setUploading]=useState(false);
  const [uploadingLogo,setUploadingLogo]=useState(false);
  const [uploadingBackground,setUploadingBackground]=useState(false);
  const [events,setEvents]=useState<AnalyticsEvent[]>([]);
  const [orders,setOrders]=useState<Order[]>([]);
  const [orderItems,setOrderItems]=useState<OrderItem[]>([]);
  const [selectedOrder,setSelectedOrder]=useState<string|null>(null);
  const [maintenanceConfirm,setMaintenanceConfirm]=useState("");
  const [customers,setCustomers]=useState<AdminCustomer[]>([]);
  const [customerSearch,setCustomerSearch]=useState("");
  const [selectedCustomer,setSelectedCustomer]=useState<string|null>(null);
  const [customerHistoryOrders,setCustomerHistoryOrders]=useState<Order[]>([]);
  const [customerEdit,setCustomerEdit]=useState({username:"",full_name:"",phone:"",email:"",ordering_enabled:true,login_enabled:true});
  const [customerPassword,setCustomerPassword]=useState("");
  const [mergeTarget,setMergeTarget]=useState("");
  const [customerActionBusy,setCustomerActionBusy]=useState(false);
  const [productReviews,setProductReviews]=useState<ProductReview[]>([]);
  const [storeReviews,setStoreReviews]=useState<StoreReview[]>([]);
  const [reviewFilter,setReviewFilter]=useState<"pending"|"approved"|"all">("pending");

  async function load(){
    const p=await supabase.from("products").select("*").order("created_at",{ascending:false});
    setProducts((p.data||[]) as Product[]);
    const s=await supabase.from("store_settings").select("*").eq("id",1).maybeSingle();
    if(s.data)setSettings({...fallbackSettings,...s.data} as StoreSettings);
    const n=await supabase.from("chatbot_nodes").select("*").order("sort_order");
    setNodes((n.data||[]) as ChatbotNode[]);
    const a=await supabase.from("analytics_events").select("*").order("created_at",{ascending:false}).limit(5000);
    setEvents((a.data||[]) as AnalyticsEvent[]);
    const o=await supabase.from("orders").select("*").order("created_at",{ascending:false}).limit(500);
    setOrders((o.data||[]) as Order[]);
    const oi=await supabase.from("order_items").select("*");
    setOrderItems((oi.data||[]) as OrderItem[]);
    const cu=await supabase.rpc("admin_customer_directory");
    setCustomers((cu.data||[]) as AdminCustomer[]);
    const pr=await supabase.from("product_reviews").select("*").order("created_at",{ascending:false}).limit(1000);
    setProductReviews((pr.data||[]) as ProductReview[]);
    const sr=await supabase.from("store_reviews").select("*").order("created_at",{ascending:false}).limit(1000);
    setStoreReviews((sr.data||[]) as StoreReview[]);
  }

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:l}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
    return()=>l.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!session){setAdminAllowed(null);return;}
    (async()=>{
      const r=await supabase.rpc("is_admin");
      const ok=!!r.data;
      setAdminAllowed(ok);
      if(ok)load();
    })();
  },[session]);

  async function login(e:FormEvent){
    e.preventDefault();
    const r=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(r.error)setMsg(r.error.message);
  }

  async function saveSettings(e:FormEvent){
    e.preventDefault();
    const r=await supabase.from("store_settings").upsert({...settings,id:1});
    setMsg(r.error?r.error.message:"Settings saved successfully.");
  }

  async function upload(file:File){
    setUploading(true);
    const name=`${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`;
    const r=await supabase.storage.from("product-images").upload(name,file);
    if(r.error)setMsg(r.error.message);
    else{
      const u=supabase.storage.from("product-images").getPublicUrl(name).data.publicUrl;
      setForm((f:any)=>({...f,image_url:u}));
      setMsg("Photo uploaded.");
    }
    setUploading(false);
  }


  async function uploadLogo(file:File){
    setUploadingLogo(true);
    setMsg("");
    const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
    const name=`logo-${Date.now()}-${safe}`;
    const r=await supabase.storage.from("branding-images").upload(name,file,{upsert:false});
    if(r.error){
      setMsg(r.error.message);
    }else{
      const u=supabase.storage.from("branding-images").getPublicUrl(name).data.publicUrl;
      setSettings(current=>({...current,logo_url:u}));
      setMsg("Logo uploaded. Click Save Website Content to publish it.");
    }
    setUploadingLogo(false);
  }

  async function uploadBackground(file:File){
    if(!file.type.startsWith("image/")){setMsg("Please select an image file.");return;}
    setUploadingBackground(true);
    setMsg("");
    const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
    const name=`background-${Date.now()}-${safe}`;
    const r=await supabase.storage.from("branding-images").upload(name,file,{upsert:false});
    if(r.error){
      setMsg(r.error.message);
    }else{
      const u=supabase.storage.from("branding-images").getPublicUrl(name).data.publicUrl;
      setSettings(current=>({...current,background_image_url:u,background_mode:"image"}));
      setMsg("Background photo uploaded. Click Save Theme to publish it.");
    }
    setUploadingBackground(false);
  }

  function removeBackgroundImage(){
    setSettings(current=>({...current,background_image_url:"",background_mode:"color"}));
    setMsg("Background image removed from the theme. Click Save Theme to publish.");
  }

  async function saveProduct(e:FormEvent){
    e.preventDefault();
    const payload={...form,price:Number(form.price)};
    const r=editId?await supabase.from("products").update(payload).eq("id",editId):await supabase.from("products").insert(payload);
    if(r.error)setMsg(r.error.message);
    else{setMsg("Product saved.");setForm(emptyProduct);setEditId(null);load()}
  }

  async function delProduct(id:string){
    if(!confirm("Delete product?"))return;
    await supabase.from("products").delete().eq("id",id); load();
  }

  async function saveNode(e:FormEvent){
    e.preventDefault();
    const payload={...node,sort_order:Number(node.sort_order),parent_id:node.parent_id||null};
    const r=editNode?await supabase.from("chatbot_nodes").update(payload).eq("id",editNode):await supabase.from("chatbot_nodes").insert(payload);
    if(r.error)setMsg(r.error.message);
    else{setMsg("Chatbot item saved.");setNode(emptyNode);setEditNode(null);load()}
  }

  async function delNode(id:string){
    if(!confirm("Delete chatbot item?"))return;
    const r=await supabase.from("chatbot_nodes").delete().eq("id",id);
    setMsg(r.error?r.error.message:"Chatbot item deleted.");
    load();
  }

  const uniqueVisitors=new Set(events.map(e=>e.session_id)).size;
  const pageViews=events.filter(e=>e.event_type==="page_view").length;
  const productViews=events.filter(e=>e.event_type==="product_view").length;
  const channelClicks=events.filter(e=>e.event_type==="channel_click").length;

  const productStats=useMemo(()=>{
    const map:Record<string,{sku:string;views:number;clicks:number;channels:number}>={};
    for(const e of events){
      if(!e.product_sku)continue;
      if(!map[e.product_sku])map[e.product_sku]={sku:e.product_sku,views:0,clicks:0,channels:0};
      if(e.event_type==="product_view")map[e.product_sku].views++;
      if(e.event_type==="product_click")map[e.product_sku].clicks++;
      if(e.event_type==="channel_click")map[e.product_sku].channels++;
    }
    return Object.values(map).sort((a,b)=>b.views-a.views);
  },[events]);


  async function updateOrderStatus(id:string,status:Order["status"]){
    const r=await supabase.from("orders").update({status}).eq("id",id);
    setMsg(r.error?r.error.message:"Order status updated.");
    load();
  }


  async function deleteOrder(id:string){
    const order=orders.find(o=>o.id===id);
    if(!order)return;
    if(!confirm(`Permanently delete order ${order.order_number}? This cannot be undone.`))return;
    const r=await supabase.from("orders").delete().eq("id",id);
    if(r.error)setMsg(r.error.message);
    else{
      setMsg(`Order ${order.order_number} deleted.`);
      if(selectedOrder===id)setSelectedOrder(null);
      load();
    }
  }

  async function deleteCancelledOrders(){
    if(maintenanceConfirm!=="DELETE"){
      setMsg("Type DELETE in the confirmation box first.");
      return;
    }
    const count=orders.filter(o=>o.status==="cancelled").length;
    if(count===0){setMsg("There are no cancelled orders to delete.");return;}
    if(!confirm(`Permanently delete ${count} cancelled order(s)? This cannot be undone.`))return;
    const r=await supabase.from("orders").delete().eq("status","cancelled");
    if(r.error)setMsg(r.error.message);
    else{
      setMsg(`${count} cancelled order(s) deleted.`);
      setMaintenanceConfirm("");
      setSelectedOrder(null);
      load();
    }
  }

  async function clearAnalyticsLogs(){
    if(maintenanceConfirm!=="DELETE"){
      setMsg("Type DELETE in the confirmation box first.");
      return;
    }
    if(!confirm("Permanently clear all analytics logs? This cannot be undone."))return;
    const r=await supabase.from("analytics_events").delete().gte("id",0);
    if(r.error)setMsg(r.error.message);
    else{
      setMsg("Analytics logs cleared.");
      setMaintenanceConfirm("");
      load();
    }
  }


  async function updateProductReview(id:string,patch:Partial<ProductReview>){
    const r=await supabase.from("product_reviews").update(patch).eq("id",id);
    setMsg(r.error?r.error.message:"Product review updated.");
    load();
  }

  async function deleteProductReview(id:string){
    if(!confirm("Permanently delete this product review?"))return;
    const r=await supabase.from("product_reviews").delete().eq("id",id);
    setMsg(r.error?r.error.message:"Product review deleted.");
    load();
  }

  async function updateStoreReview(id:string,patch:Partial<StoreReview>){
    const r=await supabase.from("store_reviews").update(patch).eq("id",id);
    setMsg(r.error?r.error.message:"Store review updated.");
    load();
  }

  async function deleteStoreReview(id:string){
    if(!confirm("Permanently delete this general review?"))return;
    const r=await supabase.from("store_reviews").delete().eq("id",id);
    setMsg(r.error?r.error.message:"General review deleted.");
    load();
  }

  const pendingReviews=productReviews.filter(r=>!r.approved).length+storeReviews.filter(r=>!r.approved).length;
  const visibleProductReviews=productReviews.filter(r=>reviewFilter==="all"||(reviewFilter==="approved"?r.approved:!r.approved));
  const visibleStoreReviews=storeReviews.filter(r=>reviewFilter==="all"||(reviewFilter==="approved"?r.approved:!r.approved));


  async function openCustomer(userId:string){
    setSelectedCustomer(userId);
    const selected=customers.find(c=>c.user_id===userId);
    if(selected)setCustomerEdit({
      username:selected.username||"",
      full_name:selected.full_name||"",
      phone:selected.phone||"",
      email:selected.email||"",
      ordering_enabled:selected.ordering_enabled!==false,
      login_enabled:selected.login_enabled!==false
    });
    setCustomerPassword("");
    setMergeTarget("");
    const r=await supabase.from("orders").select("*").eq("user_id",userId).order("created_at",{ascending:false});
    const history=(r.data||[]) as Order[];
    setCustomerHistoryOrders(history);

    // Merge customer history into the main order cache so "View Order" works
    // even for orders older than the main Admin Orders list limit.
    setOrders(current=>{
      const map=new Map<string,Order>();
      [...history,...current].forEach(o=>map.set(o.id,o));
      return Array.from(map.values()).sort((x,y)=>new Date(y.created_at).getTime()-new Date(x.created_at).getTime());
    });
  }

  async function setCustomerOrdering(userId:string,enabled:boolean){
    const r=await supabase.from("customer_profiles").update({ordering_enabled:enabled}).eq("user_id",userId);
    setMsg(r.error?r.error.message:(enabled?"Customer ordering enabled.":"Customer ordering disabled."));
    load();
  }

  async function adminCustomerAction(path:string,body:any){
    const token=session?.access_token;
    if(!token)throw new Error("Admin session expired. Please sign in again.");
    const res=await fetch(path,{
      method:"POST",
      headers:{"content-type":"application/json","authorization":`Bearer ${token}`},
      body:JSON.stringify(body)
    });
    const data:any=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data?.error||"Account action failed.");
    return data;
  }

  async function saveCustomerAccount(){
    if(!selectedCustomer)return;
    setCustomerActionBusy(true);setMsg("");
    try{
      await adminCustomerAction("/api/admin/customer-update",{
        user_id:selectedCustomer,
        ...customerEdit
      });
      setMsg("Customer account updated.");
      await load();
    }catch(e:any){setMsg(e.message||"Could not update customer.");}
    setCustomerActionBusy(false);
  }

  async function resetCustomerPassword(){
    if(!selectedCustomer)return;
    if(customerPassword.length<6){setMsg("New password must be at least 6 characters.");return;}
    if(!confirm("Reset this customer's password now? The old password will stop working."))return;
    setCustomerActionBusy(true);setMsg("");
    try{
      await adminCustomerAction("/api/admin/customer-reset-password",{
        user_id:selectedCustomer,
        password:customerPassword
      });
      setCustomerPassword("");
      setMsg("Password reset successfully. Share the new password with the customer securely.");
    }catch(e:any){setMsg(e.message||"Could not reset password.");}
    setCustomerActionBusy(false);
  }

  async function deleteCustomerAccount(){
    if(!selectedCustomer)return;
    const c=customers.find(x=>x.user_id===selectedCustomer);
    if(!c)return;
    if(!confirm(`Delete account @${c.username}? Existing orders will be preserved as historical orders but disconnected from the deleted login.`))return;
    setCustomerActionBusy(true);setMsg("");
    try{
      await adminCustomerAction("/api/admin/customer-delete",{
        user_id:selectedCustomer,
        preserve_orders:true
      });
      setSelectedCustomer(null);
      setCustomerHistoryOrders([]);
      setMsg("Customer account deleted. Historical orders were preserved.");
      await load();
    }catch(e:any){setMsg(e.message||"Could not delete account.");}
    setCustomerActionBusy(false);
  }

  async function mergeCustomerAccount(){
    if(!selectedCustomer||!mergeTarget)return;
    const source=customers.find(x=>x.user_id===selectedCustomer);
    const target=customers.find(x=>x.user_id===mergeTarget);
    if(!source||!target)return;
    if(!confirm(`Merge @${source.username} into @${target.username}? All linked orders will move to @${target.username}, then @${source.username} will be permanently deleted.`))return;
    setCustomerActionBusy(true);setMsg("");
    try{
      await adminCustomerAction("/api/admin/customer-merge",{
        source_user_id:selectedCustomer,
        target_user_id:mergeTarget
      });
      setSelectedCustomer(target.user_id);
      setMsg(`Duplicate account merged into @${target.username}.`);
      await load();
      await openCustomer(target.user_id);
    }catch(e:any){setMsg(e.message||"Could not merge accounts.");}
    setCustomerActionBusy(false);
  }

  const normalizeCustomerContact=(v:string)=>String(v||"").trim().toLowerCase().replace(/[\s()-]/g,"");
  const possibleDuplicateIds=new Set<string>();
  customers.forEach((c,i)=>customers.slice(i+1).forEach(other=>{
    const samePhone=!!c.phone&&normalizeCustomerContact(c.phone)===normalizeCustomerContact(other.phone);
    const sameEmail=!!c.email&&normalizeCustomerContact(c.email)===normalizeCustomerContact(other.email);
    if(samePhone||sameEmail){possibleDuplicateIds.add(c.user_id);possibleDuplicateIds.add(other.user_id);}
  }));

  const filteredCustomers=customers.filter(c=>{
    const q=customerSearch.trim().toLowerCase();
    if(!q)return true;
    return `${c.username} ${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q);
  });

  const totalCustomers=customers.length;
  const activeCustomers=customers.filter(c=>c.ordering_enabled).length;
  const loginEnabledCustomers=customers.filter(c=>c.login_enabled!==false).length;
  const customersWithOrders=customers.filter(c=>Number(c.order_count)>0).length;
  const customerRevenue=customers.reduce((sum,c)=>sum+Number(c.total_spent||0),0);

  const newOrders=orders.filter(o=>o.status==="new").length;

  if(!session)return <section className="admin-wrap narrow"><h1>Admin Login</h1><form className="admin-form" onSubmit={login}><input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/><input type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary-btn">Sign in</button>{msg&&<p className="notice">{msg}</p>}</form></section>;

  if(adminAllowed===false)return <section className="admin-wrap narrow"><h1>Admin access required</h1><p>This signed-in account is a customer account and cannot access the admin portal.</p><button className="primary-btn" onClick={()=>supabase.auth.signOut()}>Sign out</button></section>;
  if(adminAllowed===null)return <section className="admin-wrap narrow"><p>Checking admin access...</p></section>;

  return <section className="admin-wrap">
    <div className="admin-title"><div><h1>{settings.brand_name} Admin</h1><p>Manage content, theme, products, chatbot and analytics.</p></div><button onClick={()=>supabase.auth.signOut()}>Sign out</button></div>

    <div className="admin-tabs">
      <button className={tab==="content"?"active":""} onClick={()=>setTab("content")}>Website Content</button>
      <button className={tab==="theme"?"active":""} onClick={()=>setTab("theme")}>Theme</button>
      <button className={tab==="products"?"active":""} onClick={()=>setTab("products")}>Products & Photos</button>
      <button className={tab==="reviews"?"active":""} onClick={()=>setTab("reviews")}>Reviews {pendingReviews>0&&<span className="notif-badge">{pendingReviews}</span>}</button>
      <button className={tab==="chatbot"?"active":""} onClick={()=>setTab("chatbot")}>Chatbot</button>
      <button className={tab==="analytics"?"active":""} onClick={()=>setTab("analytics")}>Analytics</button>
      <button className={tab==="orders"?"active":""} onClick={()=>setTab("orders")}>Orders {newOrders>0&&<span className="notif-badge">{newOrders}</span>}</button>
      <button className={tab==="customers"?"active":""} onClick={()=>setTab("customers")}>Customers</button>
      <button className={tab==="maintenance"?"active":""} onClick={()=>setTab("maintenance")}>Advanced</button>
    </div>
    {msg&&<p className="notice">{msg}</p>}

    {tab==="content"&&<>
      <h2>Branding & Contact Channels</h2>
      <form className="admin-form product-form" onSubmit={saveSettings}>
        <label>Store name shown on catalog
          <input value={settings.brand_name} onChange={e=>setSettings({...settings,brand_name:e.target.value})}/>
        </label>

        <label className="upload-box">Upload logo
          <input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&uploadLogo(e.target.files[0])}/>
          {uploadingLogo&&<small>Uploading logo...</small>}
          {settings.logo_url&&<img className="admin-logo-preview" src={settings.logo_url}/>}
        </label>

        <label>Logo URL
          <input value={settings.logo_url} onChange={e=>setSettings({...settings,logo_url:e.target.value})}/>
        </label>

        <label>WhatsApp number
          <input placeholder="Example: 201001234567" value={settings.whatsapp_number} onChange={e=>setSettings({...settings,whatsapp_number:e.target.value})}/>
          <small>Use country code, without + or spaces.</small>
        </label>

        <label>Telegram username
          <input placeholder="Example: nodostore" value={settings.telegram_username} onChange={e=>setSettings({...settings,telegram_username:e.target.value})}/>
          <small>Username only; @ is optional.</small>
        </label>

        <label>Facebook page URL
          <input placeholder="https://facebook.com/yourpage" value={settings.facebook_url} onChange={e=>setSettings({...settings,facebook_url:e.target.value})}/>
        </label>

        <label>Customer contact email
          <input type="email" value={settings.contact_email} onChange={e=>setSettings({...settings,contact_email:e.target.value})}/>
        </label>

        <label>Admin order-notification email
          <input type="email" value={settings.admin_notification_email} onChange={e=>setSettings({...settings,admin_notification_email:e.target.value})}/>
          <small>This is where new-order emails will be sent after Cloudflare email secrets are configured.</small>
        </label>

        <label>Eyebrow EN<input value={settings.eyebrow_en} onChange={e=>setSettings({...settings,eyebrow_en:e.target.value})}/></label>
        <label>Eyebrow AR<input value={settings.eyebrow_ar} onChange={e=>setSettings({...settings,eyebrow_ar:e.target.value})}/></label>
        <label>Hero title EN<input value={settings.hero_title_en} onChange={e=>setSettings({...settings,hero_title_en:e.target.value})}/></label>
        <label>Hero title AR<input value={settings.hero_title_ar} onChange={e=>setSettings({...settings,hero_title_ar:e.target.value})}/></label>
        <label>Hero subtitle EN<textarea value={settings.hero_subtitle_en} onChange={e=>setSettings({...settings,hero_subtitle_en:e.target.value})}/></label>
        <label>Hero subtitle AR<textarea value={settings.hero_subtitle_ar} onChange={e=>setSettings({...settings,hero_subtitle_ar:e.target.value})}/></label>
        <label>Search placeholder EN<input value={settings.search_placeholder_en} onChange={e=>setSettings({...settings,search_placeholder_en:e.target.value})}/></label>
        <label>Search placeholder AR<input value={settings.search_placeholder_ar} onChange={e=>setSettings({...settings,search_placeholder_ar:e.target.value})}/></label>
        <label>Footer EN<input value={settings.footer_en} onChange={e=>setSettings({...settings,footer_en:e.target.value})}/></label>
        <label>Footer AR<input value={settings.footer_ar} onChange={e=>setSettings({...settings,footer_ar:e.target.value})}/></label>
        <label>Currency EN<input value={settings.currency_en} onChange={e=>setSettings({...settings,currency_en:e.target.value})}/></label>
        <label>Currency AR<input value={settings.currency_ar} onChange={e=>setSettings({...settings,currency_ar:e.target.value})}/></label>

        <div className="account-feature-settings">
          <strong>Customer Accounts & Order Tracking</strong>
          <div className="mandatory-account-note">
            Customer account is mandatory before placing any order. Guest checkout is disabled.
          </div>
          <label><input type="checkbox" checked={settings.customer_cancellation_enabled} onChange={e=>setSettings({...settings,customer_cancellation_enabled:e.target.checked})}/> Allow customers to cancel eligible orders from My Account</label>
          <small>{settings.customer_cancellation_enabled?"Mode: Mandatory account + tracking + customer cancellation":"Mode: Mandatory account + tracking, cancellation disabled"}</small>
        </div>

        <div className="channel-preview">
          <strong>Channel preview</strong>
          <div>
            <span className={settings.whatsapp_number?"configured":"missing"}>WhatsApp: {settings.whatsapp_number?"Configured":"Missing"}</span>
            <span className={settings.telegram_username?"configured":"missing"}>Telegram: {settings.telegram_username?"Configured":"Missing"}</span>
            <span className={settings.facebook_url?"configured":"missing"}>Facebook: {settings.facebook_url?"Configured":"Missing"}</span>
            <span className={settings.contact_email?"configured":"missing"}>Email: {settings.contact_email?"Configured":"Missing"}</span>
          </div>
        </div>

        <button className="primary-btn">Save Website Content</button>
      </form>
    </>}

    {tab==="theme"&&<form className="admin-form theme-form" onSubmit={saveSettings}>
      <div className="background-mode-box">
        <h2>Website Background</h2>
        <p>Choose a solid color or upload a photo. You can switch back to the saved color at any time.</p>
        <div className="background-mode-options">
          <label className={`background-mode-option ${settings.background_mode==="color"?"selected":""}`}>
            <input type="radio" name="background_mode" value="color" checked={settings.background_mode==="color"} onChange={()=>setSettings({...settings,background_mode:"color"})}/>
            <span><strong>Solid Color</strong><small>Use the Page background color below.</small></span>
          </label>
          <label className={`background-mode-option ${settings.background_mode==="image"?"selected":""}`}>
            <input type="radio" name="background_mode" value="image" checked={settings.background_mode==="image"} disabled={!settings.background_image_url} onChange={()=>setSettings({...settings,background_mode:"image"})}/>
            <span><strong>Background Photo</strong><small>Use the uploaded photo across the website.</small></span>
          </label>
        </div>
        <label className="background-upload-box">
          <strong>{settings.background_image_url?"Replace background photo":"Upload background photo"}</strong>
          <small>Recommended: landscape image, at least 1600 × 1000 px. JPG, PNG or WebP.</small>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>e.target.files?.[0]&&uploadBackground(e.target.files[0])}/>
          {uploadingBackground&&<small>Uploading background...</small>}
        </label>
        {settings.background_image_url&&<div className="background-image-admin-preview">
          <img src={settings.background_image_url} alt="Background preview"/>
          <div>
            <strong>Uploaded background</strong>
            <p>{settings.background_mode==="image"?"Currently selected as website background.":"Saved, but solid color is currently selected."}</p>
            <div className="background-preview-actions">
              <button type="button" onClick={()=>setSettings({...settings,background_mode:"image"})}>Use This Photo</button>
              <button type="button" onClick={()=>setSettings({...settings,background_mode:"color"})}>Use Solid Color</button>
              <button type="button" className="danger-action" onClick={removeBackgroundImage}>Remove Photo</button>
            </div>
          </div>
        </div>}
      </div>
      {[
        ["primary_color","Primary / buttons"],
        ["accent_color","Accent"],
        ["background_color","Page background color"],
        ["card_color","Product cards"],
        ["text_color","Main text"]
      ].map(([key,label])=><label className="color-field" key={key}><span>{label}</span><input type="color" value={(settings as any)[key]} onChange={e=>setSettings({...settings,[key]:e.target.value})}/><code>{(settings as any)[key]}</code></label>)}
      <div className="theme-preview theme-preview-background" style={{backgroundColor:settings.background_color,backgroundImage:settings.background_mode==="image"&&settings.background_image_url?`url("${settings.background_image_url}")`:"none",backgroundSize:"cover",backgroundPosition:"center",color:settings.text_color}}>
        <div className="preview-card" style={{background:settings.card_color}}><strong>{settings.brand_name}</strong><p>Theme preview</p><button type="button" style={{background:settings.primary_color}}>Button</button><span style={{color:settings.accent_color}}> Accent text</span></div>
      </div>
      <button className="primary-btn">Save Theme</button>
    </form>}

    {tab==="products"&&<>
      <form className="admin-form product-form" onSubmit={saveProduct}>
        <input required placeholder="SKU" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/>
        <input required placeholder="English name" value={form.name_en} onChange={e=>setForm({...form,name_en:e.target.value})}/>
        <input required placeholder="Arabic name" value={form.name_ar} onChange={e=>setForm({...form,name_ar:e.target.value})}/>
        <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="pearls">Pearls</option><option value="crochet">Crochet</option></select>
        <input type="number" min="0" placeholder="Price" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/>
        <label className="upload-box">Product photo<input type="file" accept="image/*" onChange={e=>e.target.files?.[0]&&upload(e.target.files[0])}/>{uploading&&<small>Uploading...</small>}{form.image_url&&<img className="admin-preview" src={form.image_url}/>}</label>
        <textarea placeholder="English description" value={form.description_en} onChange={e=>setForm({...form,description_en:e.target.value})}/>
        <textarea placeholder="Arabic description" value={form.description_ar} onChange={e=>setForm({...form,description_ar:e.target.value})}/>
        <label><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Active</label>
        <button className="primary-btn">{editId?"Update":"Add"} Product</button>
      </form>
      <div className="admin-list">{products.map(p=><div className="admin-row" key={p.id}><img src={p.image_url||"https://placehold.co/100"}/><div className="grow"><strong>{p.name_en}</strong><div>{p.name_ar}</div><div>{p.sku} • {p.price}</div></div><button onClick={()=>{setEditId(p.id);setForm({...p});window.scrollTo({top:250,behavior:"smooth"})}}>Edit</button><button className="danger" onClick={()=>delProduct(p.id)}>Delete</button></div>)}</div>
    </>}


    {tab==="reviews"&&<>
      <div className="reviews-admin-header">
        <div><h2>Reviews & Customer Feedback</h2><p>Customer submissions stay hidden until you approve them.</p></div>
        <div className="review-filter">
          <button className={reviewFilter==="pending"?"active":""} onClick={()=>setReviewFilter("pending")}>Pending</button>
          <button className={reviewFilter==="approved"?"active":""} onClick={()=>setReviewFilter("approved")}>Approved</button>
          <button className={reviewFilter==="all"?"active":""} onClick={()=>setReviewFilter("all")}>All</button>
        </div>
      </div>

      <form className="admin-form review-settings-form" onSubmit={saveSettings}>
        <div className="review-control-group">
          <strong>Product Reviews</strong>
          <label><input type="checkbox" checked={settings.product_reviews_enabled} onChange={e=>setSettings({...settings,product_reviews_enabled:e.target.checked})}/> Show approved product reviews</label>
          <label><input type="checkbox" checked={settings.product_review_submissions_enabled} disabled={!settings.product_reviews_enabled} onChange={e=>setSettings({...settings,product_review_submissions_enabled:e.target.checked})}/> Allow customers to add product reviews</label>
          <small>{!settings.product_reviews_enabled?"Mode: Hidden":settings.product_review_submissions_enabled?"Mode: Show + Allow submissions":"Mode: Show only"}</small>
        </div>
        <div className="review-control-group">
          <strong>Overall Store Reviews</strong>
          <label><input type="checkbox" checked={settings.general_reviews_enabled} onChange={e=>setSettings({...settings,general_reviews_enabled:e.target.checked})}/> Show approved overall reviews</label>
          <label><input type="checkbox" checked={settings.general_review_submissions_enabled} disabled={!settings.general_reviews_enabled} onChange={e=>setSettings({...settings,general_review_submissions_enabled:e.target.checked})}/> Allow customers to add overall feedback</label>
          <small>{!settings.general_reviews_enabled?"Mode: Hidden":settings.general_review_submissions_enabled?"Mode: Show + Allow submissions":"Mode: Show only"}</small>
        </div>
        <button className="primary-btn">Save Review Settings</button>
      </form>

      <h3>Product Reviews</h3>
      <div className="review-admin-list">
        {visibleProductReviews.length===0&&<p className="empty-admin-state">No product reviews in this filter.</p>}
        {visibleProductReviews.map(r=>{
          const p=products.find(x=>x.id===r.product_id);
          return <article className="review-admin-card" key={r.id}>
            <div className="review-admin-top">
              <div><strong>{r.customer_name}</strong><span>★★★★★ <b>{r.rating}/5</b></span></div>
              <span className={`moderation-status ${r.approved?"approved":"pending"}`}>{r.approved?"Approved":"Pending"}</span>
            </div>
            <small>{p?`${p.name_en} (${p.sku})`:"Product"} · {new Date(r.created_at).toLocaleString()}</small>
            <p>{r.comment}</p>
            <div className="review-admin-actions">
              {!r.approved&&<button onClick={()=>updateProductReview(r.id,{approved:true})}>Approve</button>}
              {r.approved&&<button onClick={()=>updateProductReview(r.id,{approved:false,featured:false})}>Unpublish</button>}
              <button className={r.featured?"active":""} disabled={!r.approved} onClick={()=>updateProductReview(r.id,{featured:!r.featured})}>{r.featured?"Featured ✓":"Feature"}</button>
              <button className="danger-action" onClick={()=>deleteProductReview(r.id)}>Delete</button>
            </div>
          </article>
        })}
      </div>

      <h3>Overall Store Reviews</h3>
      <div className="review-admin-list">
        {visibleStoreReviews.length===0&&<p className="empty-admin-state">No overall reviews in this filter.</p>}
        {visibleStoreReviews.map(r=><article className="review-admin-card" key={r.id}>
          <div className="review-admin-top">
            <div><strong>{r.customer_name}</strong><span>★★★★★ <b>{r.overall_rating}/5 overall</b></span></div>
            <span className={`moderation-status ${r.approved?"approved":"pending"}`}>{r.approved?"Approved":"Pending"}</span>
          </div>
          <small>Handling {r.handling_rating}/5 · Quality {r.service_quality_rating}/5 · Delivery {r.delivery_rating}/5 · {new Date(r.created_at).toLocaleString()}</small>
          <p>{r.comment}</p>
          <div className="review-admin-actions">
            {!r.approved&&<button onClick={()=>updateStoreReview(r.id,{approved:true})}>Approve</button>}
            {r.approved&&<button onClick={()=>updateStoreReview(r.id,{approved:false,featured:false})}>Unpublish</button>}
            <button className={r.featured?"active":""} disabled={!r.approved} onClick={()=>updateStoreReview(r.id,{featured:!r.featured})}>{r.featured?"Featured ✓":"Feature"}</button>
            <button className="danger-action" onClick={()=>deleteStoreReview(r.id)}>Delete</button>
          </div>
        </article>)}
      </div>
    </>}

    {tab==="chatbot"&&<>
      <h2>Chatbot Presentation</h2>
      <form className="admin-form product-form" onSubmit={saveSettings}>
        <label>Title EN<input value={settings.chatbot_title_en} onChange={e=>setSettings({...settings,chatbot_title_en:e.target.value})}/></label>
        <label>Title AR<input value={settings.chatbot_title_ar} onChange={e=>setSettings({...settings,chatbot_title_ar:e.target.value})}/></label>
        <label>Welcome EN<textarea value={settings.chatbot_welcome_en} onChange={e=>setSettings({...settings,chatbot_welcome_en:e.target.value})}/></label>
        <label>Welcome AR<textarea value={settings.chatbot_welcome_ar} onChange={e=>setSettings({...settings,chatbot_welcome_ar:e.target.value})}/></label>
        <label>Fallback EN<textarea value={settings.chatbot_fallback_en} onChange={e=>setSettings({...settings,chatbot_fallback_en:e.target.value})}/></label>
        <label>Fallback AR<textarea value={settings.chatbot_fallback_ar} onChange={e=>setSettings({...settings,chatbot_fallback_ar:e.target.value})}/></label>
        <button className="primary-btn">Save Chatbot Text</button>
      </form>

      <h2>Chatbot Tree</h2>
      <p>Leave Parent empty for a main topic. Select a Parent to create the next level.</p>
      <form className="admin-form product-form" onSubmit={saveNode}>
        <select value={node.parent_id||""} onChange={e=>setNode({...node,parent_id:e.target.value||null})}><option value="">No parent — main topic</option>{nodes.filter(n=>n.id!==editNode).map(n=><option key={n.id} value={n.id}>{n.title_en} / {n.title_ar}</option>)}</select>
        <input type="number" placeholder="Sort order" value={node.sort_order} onChange={e=>setNode({...node,sort_order:e.target.value})}/>
        <input required placeholder="Topic EN" value={node.title_en} onChange={e=>setNode({...node,title_en:e.target.value})}/>
        <input required placeholder="Topic AR" value={node.title_ar} onChange={e=>setNode({...node,title_ar:e.target.value})}/>
        <textarea placeholder="Answer EN" value={node.answer_en} onChange={e=>setNode({...node,answer_en:e.target.value})}/>
        <textarea placeholder="Answer AR" value={node.answer_ar} onChange={e=>setNode({...node,answer_ar:e.target.value})}/>
        <input placeholder="Keywords EN — comma separated" value={node.keywords_en} onChange={e=>setNode({...node,keywords_en:e.target.value})}/>
        <input placeholder="Keywords AR — comma separated" value={node.keywords_ar} onChange={e=>setNode({...node,keywords_ar:e.target.value})}/>
        <label><input type="checkbox" checked={node.active} onChange={e=>setNode({...node,active:e.target.checked})}/> Active</label>
        <button className="primary-btn">{editNode?"Update":"Add"} Chatbot Item</button>
      </form>
      <div className="tree-list">{nodes.map(n=><div className={`tree-node ${n.parent_id?"child":""}`} key={n.id}><div className="grow"><strong>{n.title_en} / {n.title_ar}</strong><div>{n.parent_id?"↳ Child topic":"Main topic"} • order {n.sort_order}</div><small>{n.answer_en}</small></div><button onClick={()=>{setEditNode(n.id);setNode({...n});window.scrollTo({top:450,behavior:"smooth"})}}>Edit</button><button className="danger" onClick={()=>delNode(n.id)}>Delete</button></div>)}</div>
    </>}

    {tab==="analytics"&&<>
      <div className="metrics">
        <div><strong>{uniqueVisitors}</strong><span>Visitors</span></div>
        <div><strong>{pageViews}</strong><span>Page views</span></div>
        <div><strong>{productViews}</strong><span>Product views</span></div>
        <div><strong>{channelClicks}</strong><span>Contact clicks</span></div>
      </div>
      <h2>Product Performance</h2>
      <div className="analytics-table"><div className="analytics-row head"><span>Product</span><span>Views</span><span>Product clicks</span><span>Contact clicks</span></div>{productStats.map(x=><div className="analytics-row" key={x.sku}><span>{x.sku}</span><span>{x.views}</span><span>{x.clicks}</span><span>{x.channels}</span></div>)}</div>
      <h2>Channel Clicks</h2>
      <div className="metrics small">
        {["whatsapp","telegram","facebook","email"].map(ch=><div key={ch}><strong>{events.filter(e=>e.event_type==="channel_click"&&e.channel===ch).length}</strong><span>{ch}</span></div>)}
      </div>
      <button onClick={load}>Refresh Analytics</button>
    </>}

    {tab==="orders"&&<>
      <div className="orders-header"><div><h2>Orders</h2><p>New orders appear here immediately after checkout.</p></div><button onClick={load}>Refresh</button></div>
      <div className="orders-layout">
        <div className="orders-list">
          {orders.map(o=><button key={o.id} className={`order-card ${selectedOrder===o.id?"selected":""} ${o.status==="new"?"new":""}`} onClick={()=>setSelectedOrder(o.id)}>
            <div><strong>{o.order_number}</strong><span className={`status ${o.status}`}>{o.status.replace("_"," ")}</span></div>
            <span>{o.customer_name} • {o.customer_phone}</span>
            <span>{settings.currency_en} {Number(o.total_amount).toLocaleString()}</span>
            <small>{new Date(o.created_at).toLocaleString()}</small>
          </button>)}
        </div>

        <div className="order-detail">
          {!selectedOrder?<p>Select an order to view details.</p>:(()=>{
            const o=orders.find(x=>x.id===selectedOrder);
            if(!o)return null;
            const items=orderItems.filter(x=>x.order_id===o.id);
            return <div>
              <h3>{o.order_number}</h3>
              <p><strong>Customer:</strong> {o.customer_name}</p>
              <p><strong>Phone:</strong> {o.customer_phone}</p>
              {o.customer_email&&<p><strong>Email:</strong> {o.customer_email}</p>}
              {o.customer_address&&<p><strong>Address:</strong> {o.customer_address}</p>}
              {o.notes&&<p><strong>Notes:</strong> {o.notes}</p>}
              <div className="order-items">{items.map(i=><div key={i.id}><span>{i.product_name} ({i.sku}) × {i.quantity}</span><strong>{settings.currency_en} {Number(i.line_total).toLocaleString()}</strong></div>)}</div>
              <div className="order-grand"><span>Total</span><strong>{settings.currency_en} {Number(o.total_amount).toLocaleString()}</strong></div>
              <label>Status
                <select value={o.status} onChange={e=>updateOrderStatus(o.id,e.target.value as Order["status"])}>
                  <option value="new">New</option><option value="confirmed">Confirmed</option><option value="in_progress">In Progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
                </select>
              </label>
              <div className="danger-zone-inline">
                <button className="danger-action" onClick={()=>deleteOrder(o.id)}>Delete this order permanently</button>
              </div>
            </div>
          })()}
        </div>
      </div>
    </>}



    {tab==="customers"&&<>
      <div className="customers-admin-header">
        <div>
          <h2>Customer Account Management</h2>
          <p>Manage customer profiles, login access, passwords, duplicate accounts and complete order history. Existing passwords are never visible.</p>
        </div>
        <button onClick={load}>Refresh</button>
      </div>

      <div className="customer-admin-metrics">
        <div><strong>{totalCustomers}</strong><span>Registered accounts</span></div>
        <div><strong>{loginEnabledCustomers}</strong><span>Login enabled</span></div>
        <div><strong>{activeCustomers}</strong><span>Ordering enabled</span></div>
        <div><strong>{possibleDuplicateIds.size}</strong><span>Possible duplicate records</span></div>
        <div><strong>{customersWithOrders}</strong><span>Customers with orders</span></div>
        <div><strong>{settings.currency_en} {customerRevenue.toLocaleString()}</strong><span>Non-cancelled order value</span></div>
      </div>

      <div className="customer-search-box">
        <input value={customerSearch} onChange={e=>setCustomerSearch(e.target.value)} placeholder="Search username, name, mobile or email..."/>
        <span>{filteredCustomers.length} result(s)</span>
      </div>

      <div className="customers-layout">
        <div className="customers-list">
          {filteredCustomers.length===0&&<div className="empty-admin-state">No customers found.</div>}
          {filteredCustomers.map(c=><button key={c.user_id} className={`customer-list-card ${selectedCustomer===c.user_id?"selected":""}`} onClick={()=>openCustomer(c.user_id)}>
            <div>
              <strong>{c.full_name||c.username}</strong>
              <span className={`customer-access ${c.login_enabled!==false?"enabled":"disabled"}`}>{c.login_enabled!==false?"Login On":"Login Off"}</span>
            </div>
            <span>@{c.username}</span>
            <small>{c.phone||"No mobile"} · {Number(c.order_count)} order(s)</small>
            {c.email&&<small>{c.email}</small>}
            {possibleDuplicateIds.has(c.user_id)&&<small className="duplicate-warning">Possible duplicate contact data</small>}
          </button>)}
        </div>

        <div className="customer-detail-card">
          {!selectedCustomer?<p>Select a customer to manage the account.</p>:(()=>{
            const c=customers.find(x=>x.user_id===selectedCustomer);
            if(!c)return null;
            const customerOrders=customerHistoryOrders.filter(o=>o.user_id===c.user_id);
            const duplicateCandidates=customers.filter(other=>{
              if(other.user_id===c.user_id)return false;
              const samePhone=!!c.phone&&normalizeCustomerContact(c.phone)===normalizeCustomerContact(other.phone);
              const sameEmail=!!c.email&&normalizeCustomerContact(c.email)===normalizeCustomerContact(other.email);
              return samePhone||sameEmail;
            });
            return <div>
              <div className="customer-detail-head">
                <div><h3>{c.full_name||c.username}</h3><p>@{c.username}</p></div>
                <div className="customer-status-stack">
                  <span className={`customer-access ${c.login_enabled!==false?"enabled":"disabled"}`}>{c.login_enabled!==false?"Login enabled":"Login disabled"}</span>
                  <span className={`customer-access ${c.ordering_enabled?"enabled":"disabled"}`}>{c.ordering_enabled?"Ordering enabled":"Ordering disabled"}</span>
                </div>
              </div>

              <div className="customer-data-grid">
                <div><span>Customer/Auth ID</span><strong className="customer-id">{c.user_id}</strong></div>
                <div><span>Account created</span><strong>{new Date(c.created_at).toLocaleString()}</strong></div>
                <div><span>Last sign in</span><strong>{c.last_sign_in_at?new Date(c.last_sign_in_at).toLocaleString():"Never / unavailable"}</strong></div>
                <div><span>Latest order</span><strong>{c.latest_order_at?new Date(c.latest_order_at).toLocaleString():"No orders"}</strong></div>
                <div><span>Orders</span><strong>{Number(c.order_count)}</strong></div>
                <div><span>Non-cancelled value</span><strong>{settings.currency_en} {Number(c.total_spent).toLocaleString()}</strong></div>
              </div>

              <div className="account-management-section">
                <h3>Edit Account</h3>
                <p>Changes here affect the customer's account profile. For V5.10+ accounts, changing the username also updates the hidden authentication identifier automatically.</p>
                <div className="account-edit-grid">
                  <label>Username
                    <input value={customerEdit.username} onChange={e=>setCustomerEdit({...customerEdit,username:e.target.value.toLowerCase()})}/>
                  </label>
                  <label>Full name
                    <input value={customerEdit.full_name} onChange={e=>setCustomerEdit({...customerEdit,full_name:e.target.value})}/>
                  </label>
                  <label>Mobile number
                    <input value={customerEdit.phone} onChange={e=>setCustomerEdit({...customerEdit,phone:e.target.value})} placeholder="Optional, e.g. +2010..."/>
                  </label>
                  <label>Contact email
                    <input type="email" value={customerEdit.email} onChange={e=>setCustomerEdit({...customerEdit,email:e.target.value})} placeholder="Optional"/>
                  </label>
                </div>
                <div className="account-switches">
                  <label><input type="checkbox" checked={customerEdit.login_enabled} onChange={e=>setCustomerEdit({...customerEdit,login_enabled:e.target.checked})}/> Allow customer to sign in</label>
                  <label><input type="checkbox" checked={customerEdit.ordering_enabled} onChange={e=>setCustomerEdit({...customerEdit,ordering_enabled:e.target.checked})}/> Allow customer to place new orders</label>
                </div>
                <button className="primary-btn" disabled={customerActionBusy} onClick={saveCustomerAccount}>Save Account Changes</button>
              </div>

              <div className="account-management-section">
                <h3>Reset Password</h3>
                <p>Enter a new temporary password. The old password stops working immediately. The current password can never be viewed.</p>
                <div className="password-reset-row">
                  <input type="password" minLength={6} value={customerPassword} onChange={e=>setCustomerPassword(e.target.value)} placeholder="New password (minimum 6 characters)"/>
                  <button disabled={customerActionBusy||customerPassword.length<6} onClick={resetCustomerPassword}>Reset Password</button>
                </div>
              </div>

              <div className="account-management-section">
                <h3>Duplicate Account Handling</h3>
                {duplicateCandidates.length>0&&<div className="duplicate-candidates">
                  <strong>Possible duplicates detected:</strong>
                  {duplicateCandidates.map(d=><span key={d.user_id}>@{d.username} — {d.phone||d.email}</span>)}
                </div>}
                <p>To remove a duplicate safely, select the account you want to <strong>keep</strong>. All orders from the currently-open account will move to the retained account, then the currently-open account will be deleted.</p>
                <div className="merge-row">
                  <select value={mergeTarget} onChange={e=>setMergeTarget(e.target.value)}>
                    <option value="">Select account to keep...</option>
                    {customers.filter(x=>x.user_id!==c.user_id).map(x=><option key={x.user_id} value={x.user_id}>@{x.username} — {x.full_name||"No name"} {x.phone?`— ${x.phone}`:""}</option>)}
                  </select>
                  <button className="danger-action" disabled={customerActionBusy||!mergeTarget} onClick={mergeCustomerAccount}>Merge & Remove This Duplicate</button>
                </div>
              </div>

              <div className="account-management-section danger-zone">
                <h3>Delete Account</h3>
                <p>Deletes the login and customer profile. Historical orders are preserved, but they will no longer be linked to the deleted login. Use Merge above instead when this is a duplicate of another customer.</p>
                <button className="danger-action" disabled={customerActionBusy} onClick={deleteCustomerAccount}>Delete Customer Account</button>
              </div>

              <h3>Order History</h3>
              <div className="customer-history">
                {customerOrders.length===0&&<p>No orders for this customer.</p>}
                {customerOrders.map(o=><div className="customer-history-row" key={o.id}>
                  <div><strong>{o.order_number}</strong><small>{new Date(o.created_at).toLocaleString()}</small></div>
                  <span className={`status ${o.status}`}>{o.status.replace("_"," ")}</span>
                  <strong>{settings.currency_en} {Number(o.total_amount).toLocaleString()}</strong>
                  <button onClick={()=>{setSelectedOrder(o.id);setTab("orders")}}>View Order</button>
                </div>)}
              </div>
            </div>
          })()}
        </div>
      </div>
    </>}

    {tab==="maintenance"&&<>
      <div className="maintenance-panel">
        <h2>Advanced Maintenance</h2>
        <p className="maintenance-warning">These actions permanently remove data. Use them only for test data or records you no longer need.</p>

        <label className="confirm-delete">
          Type <strong>DELETE</strong> to unlock maintenance actions
          <input value={maintenanceConfirm} onChange={e=>setMaintenanceConfirm(e.target.value)} placeholder="DELETE" autoComplete="off"/>
        </label>

        <div className="maintenance-actions">
          <div className="maintenance-card">
            <h3>Delete Cancelled Orders</h3>
            <p>Removes all orders currently marked as Cancelled, including their line items.</p>
            <strong>{orders.filter(o=>o.status==="cancelled").length} cancelled order(s)</strong>
            <button className="danger-action" disabled={maintenanceConfirm!=="DELETE"} onClick={deleteCancelledOrders}>Delete Cancelled Orders</button>
          </div>

          <div className="maintenance-card">
            <h3>Clear Analytics Logs</h3>
            <p>Resets visitor, product-view, click, and channel-click analytics.</p>
            <strong>{events.length} loaded event(s)</strong>
            <button className="danger-action" disabled={maintenanceConfirm!=="DELETE"} onClick={clearAnalyticsLogs}>Clear Analytics Logs</button>
          </div>
        </div>

        <div className="maintenance-note"><strong>Individual test orders:</strong> open Orders, select the order, then click <em>Delete this order permanently</em>.</div>
      </div>
    </>}

  </section>
}
