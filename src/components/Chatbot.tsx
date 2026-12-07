
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Bot, MessageCircle, Send, X, ChevronLeft } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useLanguage } from "../lib/language";
import { useStoreSettings } from "../lib/settings";
import type { ChatbotNode } from "../lib/types";
import { trackEvent } from "../lib/analytics";
import { WhatsAppIcon } from "./BrandIcon";

type Message = { from: "bot" | "user"; text: string };

function normalize(s:string){
  return s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
}

export default function Chatbot() {
  const { lang } = useLanguage();
  const { settings } = useStoreSettings();
  const [open,setOpen] = useState(false);
  const [text,setText] = useState("");
  const [nodes,setNodes] = useState<ChatbotNode[]>([]);
  const [parent,setParent] = useState<string|null>(null);
  const [messages,setMessages] = useState<Message[]>([]);

  useEffect(()=>{
    setMessages([{from:"bot",text:lang==="ar"?settings.chatbot_welcome_ar:settings.chatbot_welcome_en}]);
  },[lang, settings.chatbot_welcome_en, settings.chatbot_welcome_ar]);

  useEffect(()=>{
    (async()=>{
      const {data}=await supabase.from("chatbot_nodes").select("*").eq("active",true).order("sort_order");
      setNodes((data||[]) as ChatbotNode[]);
    })();
  },[]);

  const choices = useMemo(()=>nodes.filter(n=>(n.parent_id||null)===parent),[nodes,parent]);

  function answerFor(input:string){
    const q=normalize(input);
    const match=nodes.find(n=>{
      const keys=[n.keywords_en,n.keywords_ar].join(",").split(",").map(x=>normalize(x)).filter(Boolean);
      return keys.some(k=>q.includes(k));
    });
    if(match) return lang==="ar"?match.answer_ar:match.answer_en;
    return lang==="ar"?settings.chatbot_fallback_ar:settings.chatbot_fallback_en;
  }

  function submit(e:FormEvent){
    e.preventDefault();
    const value=text.trim();
    if(!value)return;
    setMessages(m=>[...m,{from:"user",text:value},{from:"bot",text:answerFor(value)}]);
    setText("");
  }

  function choose(node:ChatbotNode){
    trackEvent("chatbot_topic");
    const title=lang==="ar"?node.title_ar:node.title_en;
    const children=nodes.filter(n=>n.parent_id===node.id);
    setMessages(m=>[...m,{from:"user",text:title}]);
    if(children.length){
      setParent(node.id);
      const intro=lang==="ar"?"اختر أحد الخيارات التالية:":"Choose one of the following:";
      setMessages(m=>[...m,{from:"bot",text:intro}]);
    }else{
      const answer=lang==="ar"?node.answer_ar:node.answer_en;
      setMessages(m=>[...m,{from:"bot",text:answer}]);
    }
  }

  function openChat(){
    setOpen(true);
    trackEvent("chatbot_open");
  }

  if(!open) return <button className="chat-fab" onClick={openChat} aria-label="Open chatbot"><MessageCircle/></button>;

  return <div className="chatbox">
    <div className="chat-head">
      <div><Bot size={18}/>{lang==="ar"?settings.chatbot_title_ar:settings.chatbot_title_en}</div>
      <button onClick={()=>setOpen(false)}><X size={18}/></button>
    </div>
    <div className="chat-body">
      {messages.map((m,i)=><div key={i} className={`bubble ${m.from}`}>{m.text}</div>)}
      {parent && <button className="chat-back" onClick={()=>setParent(null)}><ChevronLeft size={15}/>{lang==="ar"?"القائمة الرئيسية":"Main menu"}</button>}
      <div className="chat-choices">
        {choices.map(n=><button key={n.id} onClick={()=>choose(n)}>{lang==="ar"?n.title_ar:n.title_en}</button>)}
      </div>
    </div>
    <form className="chat-form" onSubmit={submit}>
      <input value={text} onChange={e=>setText(e.target.value)} placeholder={lang==="ar"?"اكتب سؤالك...":"Type your question..."}/>
      <button><Send size={17}/></button>
    </form>
    {settings.whatsapp_number && <a className="chat-whatsapp" target="_blank" href={`https://wa.me/${settings.whatsapp_number}`}><WhatsAppIcon/>{lang==="ar"?"متابعة على واتساب":"Continue on WhatsApp"}</a>}
  </div>
}
