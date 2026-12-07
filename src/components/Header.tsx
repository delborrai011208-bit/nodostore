
import { Link, NavLink } from "react-router-dom";
import { ShoppingBag, ShoppingCart, UserRound } from "lucide-react";
import { useLanguage } from "../lib/language";
import { useStoreSettings } from "../lib/settings";
import { useCart } from "../lib/cart";

export default function Header() {
  const { lang, setLang } = useLanguage();
  const { settings } = useStoreSettings();
  const { count } = useCart();

  return (
    <header className="header">
      <Link to="/" className="brand">
        {settings.logo_url ? (
          <img className="brand-logo" src={settings.logo_url} alt={settings.brand_name} />
        ) : (
          <span className="brand-mark"><ShoppingBag size={19}/></span>
        )}
        <span className="brand-name">{settings.brand_name || "Nodo-Store"}</span>
      </Link>

      <div className="header-actions">
        <nav>
          <NavLink to="/">{lang === "ar" ? "الكتالوج" : "Catalog"}</NavLink>
          <NavLink to="/cart" className="cart-nav">
            <ShoppingCart size={18}/>
            {lang === "ar" ? "السلة" : "Cart"}
            {count>0 && <span className="cart-count">{count}</span>}
          </NavLink>
          <NavLink to="/account"><UserRound size={18}/>{lang === "ar" ? "حسابي" : "My Account"}</NavLink>
          <NavLink to="/admin">{lang === "ar" ? "الإدارة" : "Admin"}</NavLink>
        </nav>
        <button className="lang-btn" onClick={() => setLang(lang === "en" ? "ar" : "en")}>
          {lang === "en" ? "العربية" : "English"}
        </button>
      </div>
    </header>
  );
}
