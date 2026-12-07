
import { BrowserRouter,Route,Routes } from "react-router-dom";
import Header from "./components/Header";
import Chatbot from "./components/Chatbot";
import Catalog from "./pages/Catalog";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";
import Account from "./pages/Account";
import { LanguageProvider,useLanguage } from "./lib/language";
import { CartProvider } from "./lib/cart";
import { useStoreSettings } from "./lib/settings";
import { useEffect } from "react";

function Shell(){
  const {lang}=useLanguage();
  const {settings}=useStoreSettings();

  useEffect(()=>{
    const root=document.documentElement;
    root.style.setProperty("--primary",settings.primary_color);
    root.style.setProperty("--accent",settings.accent_color);
    root.style.setProperty("--background",settings.background_color);
    root.style.setProperty("--card",settings.card_color);
    root.style.setProperty("--text",settings.text_color);

    const useImage=settings.background_mode==="image" && !!settings.background_image_url;
    document.body.classList.toggle("has-background-image",useImage);
    document.body.style.backgroundColor=settings.background_color;
    document.body.style.backgroundImage=useImage?`url("${settings.background_image_url}")`:"none";
    document.body.style.backgroundSize=useImage?"cover":"auto";
    document.body.style.backgroundPosition=useImage?"center center":"initial";
    document.body.style.backgroundRepeat=useImage?"no-repeat":"repeat";
    document.body.style.backgroundAttachment=useImage?"fixed":"scroll";

    return ()=>{
      document.body.classList.remove("has-background-image");
      document.body.style.backgroundImage="none";
    };
  },[settings.primary_color,settings.accent_color,settings.background_color,settings.background_mode,settings.background_image_url,settings.card_color,settings.text_color]);

  return <BrowserRouter>
    <CartProvider>
      <Header/>
      <main><Routes>
        <Route path="/" element={<Catalog/>}/>
        <Route path="/cart" element={<Cart/>}/>
        <Route path="/account" element={<Account/>}/>
        <Route path="/admin" element={<Admin/>}/>
      </Routes></main>
      <Chatbot/>
      <footer>© {new Date().getFullYear()} {settings.brand_name}. {lang==="ar"?settings.footer_ar:settings.footer_en}</footer>
    </CartProvider>
  </BrowserRouter>
}
export default function App(){return <LanguageProvider><Shell/></LanguageProvider>}
