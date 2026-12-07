
import { createContext, useContext, useEffect, useState } from "react";
type Lang = "en" | "ar";
const Ctx = createContext<{lang:Lang;setLang:(l:Lang)=>void}>({lang:"en",setLang:()=>{}});
export function LanguageProvider({children}:{children:React.ReactNode}) {
  const [lang,setLang] = useState<Lang>(() => (localStorage.getItem("nodo_lang") as Lang) || "en");
  useEffect(()=>{ localStorage.setItem("nodo_lang",lang); document.documentElement.lang=lang; document.documentElement.dir=lang==="ar"?"rtl":"ltr"; },[lang]);
  return <Ctx.Provider value={{lang,setLang}}>{children}</Ctx.Provider>;
}
export const useLanguage=()=>useContext(Ctx);
