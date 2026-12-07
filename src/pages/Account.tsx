import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogIn, UserPlus, PackageSearch, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useLanguage } from "../lib/language";
import { useStoreSettings } from "../lib/settings";
import type { CustomerProfile, Order, OrderItem } from "../lib/types";

export default function Account(){
  const {lang}=useLanguage();
  const {settings}=useStoreSettings();
  const [session,setSession]=useState<any>(null);
  const [mode,setMode]=useState<"login"|"signup">("login");
  const [loginId,setLoginId]=useState("");
  const [password,setPassword]=useState("");
  const [signup,setSignup]=useState({username:"",password:"",full_name:"",phone:"",email:""});
  const [profile,setProfile]=useState<CustomerProfile|null>(null);
  const [orders,setOrders]=useState<Order[]>([]);
  const [items,setItems]=useState<OrderItem[]>([]);
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState(false);
  const normalizePhone=(value:string)=>{
    const raw=value.trim().replace(/[\s()-]/g,"");
    if(raw.startsWith("+"))return "+"+raw.slice(1).replace(/\D/g,"");
    if(raw.startsWith("00"))return "+"+raw.slice(2).replace(/\D/g,"");
    const digits=raw.replace(/\D/g,"");
    if(/^01\d{9}$/.test(digits))return "+20"+digits.slice(1);
    if(/^20\d{10}$/.test(digits))return "+"+digits;
    return digits.startsWith("+")?digits:"+"+digits;
  };


  async function loadCustomer(userId:string){
    const pr=await supabase.from("customer_profiles").select("*").eq("user_id",userId).maybeSingle();
    setProfile((pr.data||null) as CustomerProfile|null);
    const or=await supabase.from("orders").select("*").eq("user_id",userId).order("created_at",{ascending:false});
    const list=(or.data||[]) as Order[];
    setOrders(list);
    if(list.length){
      const ids=list.map(o=>o.id);
      const oi=await supabase.from("order_items").select("*").in("order_id",ids);
      setItems((oi.data||[]) as OrderItem[]);
    } else setItems([]);
  }

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{
      setSession(data.session);
      if(data.session?.user?.id)loadCustomer(data.session.user.id);
    });
    const {data:l}=supabase.auth.onAuthStateChange((_e,s)=>{
      setSession(s);
      if(s?.user?.id)loadCustomer(s.user.id);
      else {setProfile(null);setOrders([]);setItems([]);}
    });
    return()=>l.subscription.unsubscribe();
  },[]);

  async function login(e:FormEvent){
    e.preventDefault(); setBusy(true); setMsg("");
    const username=loginId.trim().toLowerCase();

    try{
      const res=await fetch("/api/customer-login",{
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({username,password})
      });
      const data:any=await res.json();
      if(res.ok&&data?.access_token&&data?.refresh_token){
        const sessionResult=await supabase.auth.setSession({
          access_token:data.access_token,
          refresh_token:data.refresh_token
        });
        setMsg(sessionResult.error?sessionResult.error.message:"");
        setBusy(false);
        return;
      }

      setMsg(data?.error||(lang==="ar"?"اسم المستخدم أو كلمة المرور غير صحيحة.":"Incorrect username or password."));
    }catch{
      setMsg(lang==="ar"?"تعذر الاتصال بخدمة تسجيل الدخول. حاول مرة أخرى.":"Could not reach the login service. Please try again.");
    }
    setBusy(false);
  }

  async function createAccount(e:FormEvent){
    e.preventDefault(); setBusy(true); setMsg("");
    const username=signup.username.trim().toLowerCase();
    const rawPhone=signup.phone.trim();
    const phone=rawPhone?normalizePhone(rawPhone):"";
    const email=signup.email.trim().toLowerCase();

    if(!/^[a-z0-9._-]{3,30}$/.test(username)){
      setMsg(lang==="ar"?"اسم المستخدم يجب أن يكون من 3 إلى 30 حرفًا ويحتوي على حروف إنجليزية أو أرقام أو . _ -":"Username must be 3–30 characters using letters, numbers, dot, underscore or hyphen.");
      setBusy(false); return;
    }
    if(signup.password.length<6){
      setMsg(lang==="ar"?"كلمة المرور يجب أن تكون 6 أحرف على الأقل.":"Password must be at least 6 characters.");
      setBusy(false); return;
    }
    if(phone&&!/^\+\d{10,15}$/.test(phone)){
      setMsg(lang==="ar"?"رقم الهاتف اختياري، ولكن إذا أدخلته فيجب أن يكون صحيحًا.":"Mobile is optional, but if entered it must be valid.");
      setBusy(false); return;
    }
    if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      setMsg(lang==="ar"?"البريد الإلكتروني اختياري، ولكن إذا أدخلته فيجب أن يكون صحيحًا.":"Email is optional, but if entered it must be valid.");
      setBusy(false); return;
    }

    try{
      const res=await fetch("/api/customer-signup",{
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({
          username,
          password:signup.password,
          full_name:signup.full_name.trim(),
          phone,
          email
        })
      });
      const data:any=await res.json();
      if(!res.ok){
        setMsg(data?.error||(lang==="ar"?"تعذر إنشاء الحساب.":"Could not create account."));
        setBusy(false); return;
      }

      if(data?.access_token&&data?.refresh_token){
        const sessionResult=await supabase.auth.setSession({
          access_token:data.access_token,
          refresh_token:data.refresh_token
        });
        setMsg(sessionResult.error?sessionResult.error.message:(lang==="ar"?"تم إنشاء الحساب بنجاح.":"Account created successfully."));
      }else{
        setMsg(lang==="ar"?"تم إنشاء الحساب. سجل الدخول باسم المستخدم وكلمة المرور.":"Account created. Sign in with your username and password.");
        setMode("login");
        setLoginId(username);
      }
    }catch{
      setMsg(lang==="ar"?"تعذر الاتصال بخدمة إنشاء الحساب. حاول مرة أخرى.":"Could not reach the account service. Please try again.");
    }
    setBusy(false);
  }

  async function cancelOrder(order:Order){
    const reason=prompt(lang==="ar"?"سبب الإلغاء (اختياري):":"Cancellation reason (optional):")||"";
    if(!confirm(lang==="ar"?`تأكيد إلغاء الطلب ${order.order_number}؟`:`Cancel order ${order.order_number}?`))return;
    setBusy(true);setMsg("");
    const r=await supabase.rpc("cancel_my_order",{p_order_id:order.id,p_reason:reason});
    if(r.error){setMsg(r.error.message);setBusy(false);return;}
    try{
      await fetch("/api/order-cancel-notify",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({order_id:order.id})});
    }catch{}
    setMsg(lang==="ar"?"تم إلغاء الطلب وإخطار الإدارة.":"Order cancelled and admin notified.");
    if(session?.user?.id)await loadCustomer(session.user.id);
    setBusy(false);
  }

  const statusLabel=(s:Order["status"])=>{
    const en:any={new:"New",confirmed:"Confirmed",in_progress:"In progress",completed:"Completed",cancelled:"Cancelled"};
    const ar:any={new:"جديد",confirmed:"مؤكد",in_progress:"قيد التنفيذ",completed:"مكتمل",cancelled:"ملغي"};
    return lang==="ar"?ar[s]:en[s];
  };

  if(!session)return <section className="account-page">
    <div className="account-auth-card">
      <div className="account-tabs">
        <button className={mode==="login"?"active":""} onClick={()=>setMode("login")}><LogIn size={17}/>{lang==="ar"?"تسجيل الدخول":"Sign in"}</button>
        <button className={mode==="signup"?"active":""} onClick={()=>setMode("signup")}><UserPlus size={17}/>{lang==="ar"?"حساب جديد":"Create account"}</button>
      </div>
      {mode==="login"?<form className="account-form" onSubmit={login}>
        <h1>{lang==="ar"?"حسابي":"My Account"}</h1>
        <p>{lang==="ar"?"سجل الدخول باسم المستخدم وكلمة المرور لتتبع طلباتك.":"Sign in with your username and password to track your orders."}</p>
        <label>{lang==="ar"?"اسم المستخدم":"Username"}<input required value={loginId} onChange={e=>setLoginId(e.target.value)}/></label>
        <label>{lang==="ar"?"كلمة المرور":"Password"}<input required type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        <button className="primary-btn" disabled={busy}>{lang==="ar"?"دخول":"Sign in"}</button>
      </form>:<form className="account-form" onSubmit={createAccount}>
        <h1>{lang==="ar"?"إنشاء حساب":"Create Account"}</h1>
        <label>{lang==="ar"?"اسم المستخدم":"Username"}<input required minLength={3} maxLength={30} value={signup.username} onChange={e=>setSignup({...signup,username:e.target.value})}/></label>
        <label>{lang==="ar"?"الاسم الكامل":"Full name"}<input required value={signup.full_name} onChange={e=>setSignup({...signup,full_name:e.target.value})}/></label>
        <label>{lang==="ar"?"رقم الهاتف المحمول (اختياري)":"Mobile number (optional)"}<input inputMode="tel" placeholder={lang==="ar"?"مثال: 01012345678":"Example: 01012345678"} value={signup.phone} onChange={e=>setSignup({...signup,phone:e.target.value})}/></label>
        <label>{lang==="ar"?"البريد الإلكتروني (اختياري)":"Email (optional)"}<input type="email" value={signup.email} onChange={e=>setSignup({...signup,email:e.target.value})}/><small>{lang==="ar"?"يمكنك ترك الهاتف والبريد فارغين.":"You may leave both mobile and email blank."}</small></label>
        <label>{lang==="ar"?"كلمة المرور":"Password"}<input required minLength={6} type="password" value={signup.password} onChange={e=>setSignup({...signup,password:e.target.value})}/></label>
        <button className="primary-btn" disabled={busy}>{lang==="ar"?"إنشاء الحساب":"Create account"}</button>
      </form>}
      {msg&&<p className="notice">{msg}</p>}
    </div>
  </section>;

  return <section className="account-page">
    <div className="account-heading">
      <div><h1>{lang==="ar"?"حسابي":"My Account"}</h1><p>{profile?`@${profile.username}`:(session.user.phone||"Customer")}</p></div>
      <button onClick={()=>supabase.auth.signOut()}><LogOut size={16}/>{lang==="ar"?"تسجيل الخروج":"Sign out"}</button>
    </div>
    {msg&&<p className="notice">{msg}</p>}
    {profile&&profile.ordering_enabled===false&&<div className="account-ordering-disabled">
      {lang==="ar"?"تم إيقاف إمكانية إرسال طلبات جديدة لهذا الحساب. يمكنك متابعة طلباتك السابقة والتواصل مع المتجر للمساعدة.":"New ordering is disabled for this account. You can still track previous orders and contact the store for assistance."}
    </div>}
    <div className="orders-track-title"><PackageSearch/><div><h2>{lang==="ar"?"طلباتي":"My Orders"}</h2><p>{lang==="ar"?"تابع حالة الطلب أو ألغِ الطلبات المؤهلة.":"Track status or cancel eligible orders."}</p></div></div>
    {!orders.length?<div className="empty-cart"><p>{lang==="ar"?"لا توجد طلبات حتى الآن.":"No orders yet."}</p><Link className="primary-btn inline-btn" to="/">{lang==="ar"?"تصفح المنتجات":"Browse products"}</Link></div>:
    <div className="customer-orders">
      {orders.map(o=>{
        const oi=items.filter(x=>x.order_id===o.id);
        const canCancel=o.status==="new"||o.status==="confirmed";
        return <article className="customer-order-card" key={o.id}>
          <div className="customer-order-head"><div><strong>{o.order_number}</strong><small>{new Date(o.created_at).toLocaleString()}</small></div><span className={`status ${o.status}`}>{statusLabel(o.status)}</span></div>
          <div className="order-progress">
            {["new","confirmed","in_progress","completed"].map((x,i)=>{
              const order=["new","confirmed","in_progress","completed"];
              const current=order.indexOf(o.status);
              return <span key={x} className={o.status==="cancelled"?"cancelled":i<=current?"done":""}>{i+1}</span>
            })}
          </div>
          <div className="customer-order-items">{oi.map(x=><div key={x.id}><span>{x.product_name} × {x.quantity}</span><strong>{Number(x.line_total).toLocaleString()}</strong></div>)}</div>
          <div className="customer-order-total"><span>{lang==="ar"?"الإجمالي":"Total"}</span><strong>{Number(o.total_amount).toLocaleString()}</strong></div>
          {o.status==="cancelled"&&o.cancellation_reason&&<p className="cancel-note">{lang==="ar"?"سبب الإلغاء":"Cancellation reason"}: {o.cancellation_reason}</p>}
          {settings.customer_cancellation_enabled&&canCancel&&<button className="cancel-order-btn" disabled={busy} onClick={()=>cancelOrder(o)}>{lang==="ar"?"إلغاء الطلب":"Cancel order"}</button>}
          {settings.customer_cancellation_enabled&&!canCancel&&o.status!=="cancelled"&&<small>{lang==="ar"?"لا يمكن الإلغاء من الحساب بعد بدء التنفيذ. تواصل معنا إذا كنت تحتاج مساعدة.":"Online cancellation is unavailable after processing starts. Contact us if you need help."}</small>}
          {!settings.customer_cancellation_enabled&&o.status!=="cancelled"&&<small>{lang==="ar"?"إلغاء الطلب من الحساب غير متاح حاليًا. تواصل معنا إذا كنت تحتاج مساعدة.":"Customer cancellation is currently disabled. Contact us if you need help."}</small>}
        </article>
      })}
    </div>}
  </section>;
}
