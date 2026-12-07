
import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingCart, CheckCircle2 } from "lucide-react";
import { useCart } from "../lib/cart";
import { useLanguage } from "../lib/language";
import { useStoreSettings } from "../lib/settings";
import { supabase } from "../lib/supabase";

export default function Cart(){
  const {lang}=useLanguage();
  const {settings}=useStoreSettings();
  const {items,setQuantity,remove,total,clear}=useCart();
  const [customer,setCustomer]=useState({name:"",phone:"",email:"",address:"",notes:""});
  const [session,setSession]=useState<any>(null);
  const [submitting,setSubmitting]=useState(false);
  const [result,setResult]=useState<{order_number:string,total_amount:number}|null>(null);
  const [error,setError]=useState("");
  const currency=lang==="ar"?settings.currency_ar:settings.currency_en;

  useEffect(()=>{
    supabase.auth.getSession().then(async({data})=>{
      setSession(data.session);
      if(data.session?.user){
        const u=data.session.user;
        const pr=await supabase.from("customer_profiles").select("*").eq("user_id",u.id).maybeSingle();
        setCustomer(c=>({
          ...c,
          name:pr.data?.full_name||u.user_metadata?.full_name||c.name,
          phone:pr.data?.phone||u.user_metadata?.phone||c.phone,
          email:pr.data?.contact_email||c.email
        }));
      }
    });
    const {data:l}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
    return()=>l.subscription.unsubscribe();
  },[]);

  async function submit(e:FormEvent){
    e.preventDefault();
    if(!items.length)return;
    if(!session){setError(lang==="ar"?"يجب تسجيل الدخول أو إنشاء حساب قبل إرسال الطلب.":"You must sign in or create an account before placing an order.");return;}
    setSubmitting(true); setError("");
    const payload=items.map(x=>({product_id:x.product.id,quantity:x.quantity}));
    const {data,error}=await supabase.rpc("create_catalog_order",{
      p_customer_name:customer.name,
      p_customer_phone:customer.phone,
      p_customer_email:customer.email,
      p_customer_address:customer.address,
      p_notes:customer.notes,
      p_items:payload
    });
    if(error){
      setError(error.message);
      setSubmitting(false);
      return;
    }

    const created=data as {id:string;order_number:string;total_amount:number};
    try{
      await fetch("/api/order-notify",{
        method:"POST",
        headers:{"content-type":"application/json"},
        body:JSON.stringify({
          order_id:created.id,
          order_number:created.order_number
        })
      });
    }catch{}

    setResult({order_number:created.order_number,total_amount:Number(created.total_amount)});
    clear();
    setSubmitting(false);
  }

  if(result) return <section className="cart-page success-card">
    <CheckCircle2 size={54}/>
    <h1>{lang==="ar"?"تم استلام طلبك":"Order received"}</h1>
    <p>{lang==="ar"?"رقم الطلب":"Order number"}: <strong>{result.order_number}</strong></p>
    <p>{lang==="ar"?"الإجمالي":"Total"}: <strong>{lang==="ar"?`${result.total_amount} ${currency}`:`${currency} ${result.total_amount}`}</strong></p>
    <p>{lang==="ar"?"سنتواصل معك لتأكيد الطلب.":"We will contact you to confirm the order."}</p>
    <div className="success-actions"><Link className="primary-btn inline-btn" to="/account">{lang==="ar"?"تتبع الطلب":"Track order"}</Link><Link className="inline-btn secondary-link" to="/">{lang==="ar"?"العودة للكتالوج":"Back to catalog"}</Link></div>
  </section>;

  return <section className="cart-page">
    <div className="cart-title"><ShoppingCart/><div><h1>{lang==="ar"?"سلة الطلب":"Order Cart"}</h1><p>{lang==="ar"?"راجع المنتجات قبل إرسال الطلب.":"Review your selected products before submitting."}</p></div></div>

    {!items.length ? <div className="empty-cart"><p>{lang==="ar"?"لم تختر أي منتجات بعد.":"You have not selected any products yet."}</p><Link to="/" className="primary-btn inline-btn">{lang==="ar"?"تصفح المنتجات":"Browse products"}</Link></div> :
    <>
      <div className="receipt">
        <div className="receipt-head"><span>{lang==="ar"?"المنتج":"Product"}</span><span>{lang==="ar"?"الكمية":"Qty"}</span><span>{lang==="ar"?"السعر":"Price"}</span><span>{lang==="ar"?"الإجمالي":"Total"}</span><span></span></div>
        {items.map(({product,quantity})=><div className="receipt-row" key={product.id}>
          <div className="receipt-product"><img src={product.image_url||"https://placehold.co/80"}/><div><strong>{lang==="ar"?product.name_ar:product.name_en}</strong><small>{product.sku}</small></div></div>
          <div className="qty-control"><button onClick={()=>setQuantity(product.id,quantity-1)}><Minus size={14}/></button><span>{quantity}</span><button onClick={()=>setQuantity(product.id,quantity+1)}><Plus size={14}/></button></div>
          <span>{product.price.toLocaleString()}</span>
          <strong>{(product.price*quantity).toLocaleString()}</strong>
          <button className="icon-btn danger" onClick={()=>remove(product.id)}><Trash2 size={17}/></button>
        </div>)}
        <div className="receipt-total"><span>{lang==="ar"?"الإجمالي الكلي":"Grand Total"}</span><strong>{lang==="ar"?`${total.toLocaleString()} ${currency}`:`${currency} ${total.toLocaleString()}`}</strong></div>
      </div>

      {!session?<div className="checkout-form account-required">
        <h2>{lang==="ar"?"يجب أن يكون لديك حساب لإرسال الطلب":"An account is required to place an order"}</h2>
        <p>{lang==="ar"?"سجل الدخول أو أنشئ حسابًا أولًا. بعد ذلك يمكنك إرسال الطلب ومتابعة حالته من حسابك.":"Sign in or create an account first. You can then place the order and track its status from My Account."}</p>
        <Link className="primary-btn inline-btn" to="/account">{lang==="ar"?"تسجيل الدخول / إنشاء حساب":"Sign in / Create account"}</Link>
      </div>:<form className="checkout-form" onSubmit={submit}>
        <h2>{lang==="ar"?"بيانات المشتري":"Buyer Details"}</h2>
        <div className="checkout-grid">
          <label>{lang==="ar"?"الاسم":"Name"}<input required value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})}/></label>
          <label>{lang==="ar"?"رقم الهاتف":"Phone"}<input required value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})}/></label>
          <label>{lang==="ar"?"البريد الإلكتروني (اختياري)":"Email (optional)"}<input type="email" value={customer.email} onChange={e=>setCustomer({...customer,email:e.target.value})}/></label>
          <label>{lang==="ar"?"العنوان":"Address"}<input value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})}/></label>
        </div>
        <label>{lang==="ar"?"ملاحظات":"Notes"}<textarea value={customer.notes} onChange={e=>setCustomer({...customer,notes:e.target.value})}/></label>
        {error&&<p className="notice">{error}</p>}
        <button className="primary-btn checkout-btn" disabled={submitting}>{submitting?(lang==="ar"?"جارٍ إرسال الطلب...":"Submitting..."):(lang==="ar"?"تأكيد الطلب":"Place Order")}</button>
      </form>}
    </>}
  </section>
}
