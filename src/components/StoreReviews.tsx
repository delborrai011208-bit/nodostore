import { FormEvent, useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useLanguage } from "../lib/language";
import type { StoreReview } from "../lib/types";

function Stars({value}:{value:number}){
  return <span className="review-stars large">
    {[1,2,3,4,5].map(n=><Star key={n} size={17} fill={n<=Math.round(value)?"currentColor":"none"}/>)}
  </span>;
}
function avg(items:StoreReview[],key:keyof StoreReview){
  if(!items.length)return 0;
  return items.reduce((s,r)=>s+Number(r[key]||0),0)/items.length;
}

export default function StoreReviews({allowSubmit=true}:{allowSubmit?:boolean}){
  const {lang}=useLanguage();
  const [reviews,setReviews]=useState<StoreReview[]>([]);
  const [name,setName]=useState("");
  const [handling,setHandling]=useState(5);
  const [quality,setQuality]=useState(5);
  const [delivery,setDelivery]=useState(5);
  const [overall,setOverall]=useState(5);
  const [comment,setComment]=useState("");
  const [msg,setMsg]=useState("");
  const [sending,setSending]=useState(false);

  async function load(){
    const {data}=await supabase.from("store_reviews").select("*").eq("approved",true)
      .order("featured",{ascending:false}).order("created_at",{ascending:false}).limit(30);
    setReviews((data||[]) as StoreReview[]);
  }
  useEffect(()=>{load()},[]);

  const scores=useMemo(()=>({
    handling:avg(reviews,"handling_rating"),
    quality:avg(reviews,"service_quality_rating"),
    delivery:avg(reviews,"delivery_rating"),
    overall:avg(reviews,"overall_rating")
  }),[reviews]);

  async function submit(e:FormEvent){
    e.preventDefault();
    setSending(true); setMsg("");
    const {error}=await supabase.from("store_reviews").insert({
      customer_name:name.trim().slice(0,80),
      handling_rating:handling,
      service_quality_rating:quality,
      delivery_rating:delivery,
      overall_rating:overall,
      comment:comment.trim().slice(0,1200)
    });
    if(error)setMsg(error.message);
    else{
      setName("");setHandling(5);setQuality(5);setDelivery(5);setOverall(5);setComment("");
      setMsg(lang==="ar"?"شكرًا لمشاركتك رأيك. سيتم نشره بعد المراجعة.":"Thanks for your feedback. It will appear after admin approval.");
    }
    setSending(false);
  }

  const metric=(en:string,ar:string,value:number)=><div className="review-metric">
    <span>{lang==="ar"?ar:en}</span><strong>{reviews.length?value.toFixed(1):"—"}</strong><Stars value={value}/>
  </div>;

  return <section className="store-reviews-section">
    <div className="section-heading">
      <div><span className="eyebrow">{lang==="ar"?"آراء عملائنا":"CUSTOMER FEEDBACK"}</span>
      <h2>{lang==="ar"?"تجربة العملاء مع Nodo-Store":"The Nodo-Store customer experience"}</h2></div>
      {reviews.length>0&&<span className="reviews-count">{reviews.length} {lang==="ar"?"تقييم منشور":"published reviews"}</span>}
    </div>

    <div className="review-metrics">
      {metric("Order handling","التعامل مع الطلبات",scores.handling)}
      {metric("Service quality","جودة الخدمة",scores.quality)}
      {metric("Delivery time","وقت التوصيل",scores.delivery)}
      {metric("Overall","التقييم العام",scores.overall)}
    </div>

    {reviews.length>0&&<div className="general-review-grid">
      {reviews.slice(0,6).map(r=><article className="general-review-card" key={r.id}>
        <div className="review-card-head"><strong>{r.customer_name}</strong><Stars value={r.overall_rating}/></div>
        <p>{r.comment}</p>
        <small>{lang==="ar"?"التعامل":"Handling"} {r.handling_rating}/5 · {lang==="ar"?"الجودة":"Quality"} {r.service_quality_rating}/5 · {lang==="ar"?"التوصيل":"Delivery"} {r.delivery_rating}/5</small>
      </article>)}
    </div>}

    {allowSubmit?<details className="general-feedback-box">
      <summary>{lang==="ar"?"شاركنا تجربتك":"Share your experience"}</summary>
      <form className="general-feedback-form" onSubmit={submit}>
        <input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder={lang==="ar"?"الاسم":"Your name"}/>
        <div className="rating-grid">
          <label>{lang==="ar"?"التعامل مع الطلب":"Order handling"}<select value={handling} onChange={e=>setHandling(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>
          <label>{lang==="ar"?"جودة الخدمة":"Service quality"}<select value={quality} onChange={e=>setQuality(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>
          <label>{lang==="ar"?"وقت التوصيل":"Delivery time"}<select value={delivery} onChange={e=>setDelivery(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>
          <label>{lang==="ar"?"التقييم العام":"Overall"}<select value={overall} onChange={e=>setOverall(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>
        </div>
        <textarea required maxLength={1200} value={comment} onChange={e=>setComment(e.target.value)} placeholder={lang==="ar"?"اكتب رأيك عن تجربة الطلب والخدمة والتوصيل...":"Tell us about ordering, service quality and delivery..."}/>
        <button className="primary-btn" disabled={sending}>{sending?(lang==="ar"?"جارٍ الإرسال...":"Sending..."):(lang==="ar"?"إرسال رأيك":"Submit feedback")}</button>
        {msg&&<small className="review-message">{msg}</small>}
      </form>
    </details>:<div className="general-feedback-box review-readonly-note">{lang==="ar"?"آراء العملاء معروضة للقراءة فقط حاليًا.":"Customer feedback is currently shown in read-only mode."}</div>}
  </section>;
}
