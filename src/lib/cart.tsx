
import { createContext, useContext, useMemo, useState } from "react";
import type { CartItem, Product } from "./types";

type CartContextType = {
  items: CartItem[];
  add: (product: Product) => void;
  toggle: (product: Product, selected: boolean) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  count: number;
  total: number;
  has: (productId: string) => boolean;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({children}:{children:React.ReactNode}) {
  const [items,setItems] = useState<CartItem[]>([]);

  function add(product:Product) {
    setItems(current => {
      const existing=current.find(x=>x.product.id===product.id);
      if(existing) return current;
      return [...current,{product,quantity:1}];
    });
  }

  function toggle(product:Product,selected:boolean) {
    if(selected) add(product);
    else remove(product.id);
  }

  function setQuantity(productId:string,quantity:number) {
    const q=Math.max(1,Math.floor(quantity||1));
    setItems(current=>current.map(x=>x.product.id===productId?{...x,quantity:q}:x));
  }

  function remove(productId:string) {
    setItems(current=>current.filter(x=>x.product.id!==productId));
  }

  function clear(){setItems([])}
  function has(productId:string){return items.some(x=>x.product.id===productId)}

  const count=useMemo(()=>items.reduce((a,b)=>a+b.quantity,0),[items]);
  const total=useMemo(()=>items.reduce((a,b)=>a+(b.product.price*b.quantity),0),[items]);

  return <CartContext.Provider value={{items,add,toggle,setQuantity,remove,clear,count,total,has}}>
    {children}
  </CartContext.Provider>;
}

export function useCart(){
  const ctx=useContext(CartContext);
  if(!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
