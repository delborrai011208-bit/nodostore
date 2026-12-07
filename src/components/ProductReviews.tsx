import { FormEvent, useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useLanguage } from "../lib/language";
import type { Product, ProductReview } from "../lib/types";

function Stars({value}:{value:number}){
  return <span className="review-stars" aria-label={`${value} out of 5`}>
    {[1,2,3,4,5].map(n=><Star key={n} size={15} fill={n<=Math.round(value)?"currentColor":"none"} />)}
  </span>;
}

export default function ProductReviews({product,allowSubmit=true}:{product:Product;allowSubmit?:boolean}){
  const {lang}=useLanguage();
  const [reviews,setReviews]=useState<ProductReview[]>([]);
  const [open,setOpen]=useState(false);
  const [name,setName]=useState("");
  const [rating,setRating]=useState(5);
  const [comment,setComment]=useState("");
  const [msg,setMsg]=useState("");
  const [sending,setSending]=useState(false);

  async function load(){
    const {data}=await supabase
      .from("product_reviews")
      .select("*")
      .eq("product_id",product.id)
      .eq("approved",true)
      .order("featured",{ascending:false})
      .order("created_at",{ascending:false});
    setReviews((data||[]) as ProductReview[]);
  }

  useEffect(()=>{load()},[product.id]);

  const avg=useMemo(()=>reviews.length?reviews.reduce((s,r)=>s+Number(r.rating),0)/reviews.length:0,[reviews]);

  async function submit(e:FormEvent){
    e.preventDefault();
    if(!name.trim()||!comment.trim())return;
    setSending(true);
    setMsg("");
    const {error}=await supabase.from("product_reviews").insert({
      product_id:product.id,
      customer_name:name.trim().slice(0,80),
      rating,
      comment:comment.trim().slice(0,1000)
    });
    if(error)setMsg(error.message);
    else{
      setName(""); setRating(5); setComment("");
      setMsg(lang==="ar"?"شكرًا لك. سيتم نشر تقييمك بعد مراجعته.":"Thank you. Your review will appear after admin approval.");
    }
    setSending(false);
  }

  return <div className="product-reviews">
    <button type="button" className="reviews-toggle" onClick={()=>setOpen(!open)}>
      <span>{lang==="ar"?"تقييمات العملاء":"Customer reviews"}</span>
      <span>{reviews.length?<><Stars value={avg}/> <small>{avg.toFixed(1)} ({reviews.length})</small></>:<small>{lang==="ar"?"كن أول من يقيّم":"Be the first to review"}</small>}</span>
    </button>

    {open&&<div className="product-reviews-body">
      {reviews.length>0&&<div className="review-list compact">
        {reviews.slice(0,5).map(r=><article className="review-card" key={r.id}>
          <div className="review-card-head"><strong>{r.customer_name}</strong><Stars value={r.rating}/></div>
          <p>{r.comment}</p>
        </article>)}
      </div>}

      {allowSubmit&&<form className="review-form" onSubmit={submit}>
        <strong>{lang==="ar"?"اكتب تقييمك":"Write a review"}</strong>
        <input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder={lang==="ar"?"الاسم":"Your name"}/>
        <label>{lang==="ar"?"التقييم":"Rating"}
          <select value={rating} onChange={e=>setRating(Number(e.target.value))}>
            <option value={5}>5 - Excellent</option>
            <option value={4}>4 - Very good</option>
            <option value={3}>3 - Good</option>
            <option value={2}>2 - Fair</option>
            <option value={1}>1 - Poor</option>
          </select>
        </label>
        <textarea required maxLength={1000} value={comment} onChange={e=>setComment(e.target.value)} placeholder={lang==="ar"?"اكتب رأيك في المنتج...":"Tell us what you think about this product..."}/>
        <button className="primary-btn" disabled={sending}>{sending?(lang==="ar"?"جارٍ الإرسال...":"Sending..."):(lang==="ar"?"إرسال التقييم":"Submit review")}</button>
        {msg&&<small className="review-message">{msg}</small>}
      </form>}
      {!allowSubmit&&<small className="review-readonly-note">{lang==="ar"?"التقييمات معروضة للقراءة فقط حاليًا.":"Reviews are currently shown in read-only mode."}</small>}
    </div>}
  </div>;
}
