
import { useEffect,useMemo,useState } from "react";
import ProductCard from "../components/ProductCard";
import { supabase } from "../lib/supabase";
import type { Product } from "../lib/types";
import { useLanguage } from "../lib/language";
import { useStoreSettings } from "../lib/settings";
import { trackEvent } from "../lib/analytics";
import StoreReviews from "../components/StoreReviews";

const demo:Product[]=[
 {id:"d1",sku:"PN-001",name_en:"Classic Pearl Bracelet",name_ar:"سوار لؤلؤ كلاسيكي",category:"pearls",price:650,description_en:"Elegant handmade pearl bracelet.",description_ar:"سوار لؤلؤ أنيق مصنوع يدويًا.",image_url:"https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=80",active:true,featured:true},
 {id:"d2",sku:"CR-001",name_en:"Crochet Tote Bag",name_ar:"شنطة كروشيه",category:"crochet",price:900,description_en:"Handmade crochet tote bag for everyday use.",description_ar:"شنطة كروشيه مصنوعة يدويًا للاستخدام اليومي.",image_url:"https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=900&q=80",active:true,featured:true}
];
export default function Catalog(){
 const {lang}=useLanguage(); const {settings}=useStoreSettings(); const [products,setProducts]=useState<Product[]>([]); const [category,setCategory]=useState<"all"|"pearls"|"crochet">("all"); const [q,setQ]=useState("");
 useEffect(()=>{ trackEvent("page_view"); },[]);
 useEffect(()=>{(async()=>{const {data,error}=await supabase.from("products").select("*").eq("active",true).order("created_at",{ascending:false}); setProducts(error||!data?.length?demo:data as Product[])})()},[]);
 const filtered=useMemo(()=>products.filter(p=>(category==="all"||p.category===category)&&`${p.name_en} ${p.name_ar} ${p.sku}`.toLowerCase().includes(q.toLowerCase())),[products,category,q]);
 const lab={all:lang==="ar"?"الكل":"All",pearls:lang==="ar"?"اللؤلؤ":"Pearls",crochet:lang==="ar"?"الكروشيه":"Crochet"};
 return <><section className="hero"><div className="eyebrow">{lang==="ar"?"يدوي • لؤلؤ • كروشيه":"HANDMADE • PEARLS • CROCHET"}</div><h1>{lang==="ar"?settings.hero_title_ar:settings.hero_title_en}</h1><p>{lang==="ar"?settings.hero_subtitle_ar:settings.hero_subtitle_en}</p></section>
 <section className="toolbar"><input placeholder={lang==="ar"?"ابحث بالاسم أو كود المنتج...":"Search by name or product code..."} value={q} onChange={e=>setQ(e.target.value)}/><div className="filters">{(["all","pearls","crochet"] as const).map(x=><button key={x} className={category===x?"active":""} onClick={()=>setCategory(x)}>{lab[x]}</button>)}</div></section>
 <section className="grid">{filtered.map(p=><ProductCard key={p.id} product={p} settings={settings}/>)}</section>
 {settings.general_reviews_enabled&&<StoreReviews allowSubmit={settings.general_review_submissions_enabled}/>}</>
}
