import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StoreProduct } from '@/lib/store-catalog';
import type { CustomerDetails } from '@/lib/store-schemas';
import { fetchProduct } from '@/lib/catalog.functions';
export interface CartItem {
  lineId:string|null;product:StoreProduct;variantId:string;variantTitle:string;price:{amount:string;currencyCode:string};quantity:number;selectedOptions:Array<{name:string;value:string}>;
}
interface CartStore {
  items:CartItem[];isLoading:boolean;isSyncing:boolean;customer:CustomerDetails|null;requestId:string|null;
  addItem:(item:Omit<CartItem,'lineId'>)=>Promise<void>;updateQuantity:(id:string,quantity:number)=>Promise<void>;removeItem:(id:string)=>Promise<void>;
  clearCart:()=>void;syncCart:()=>Promise<void>;setCustomer:(c:CustomerDetails)=>Promise<void>;ensureRequestId:()=>string;
}
export const useCartStore=create<CartStore>()(persist((set,get)=>({
  items:[],isLoading:false,isSyncing:false,customer:null,requestId:null,
  addItem:async(item)=>{const existing=get().items.find(i=>i.variantId===item.variantId);const quantity=(existing?.quantity??0)+item.quantity;set({items:existing?get().items.map(i=>i.variantId===item.variantId?{...i,quantity}:i):[...get().items,{...item,lineId:null}],requestId:null});},
  updateQuantity:async(id,quantity)=>{if(quantity<=0)return get().removeItem(id);set({items:get().items.map(i=>i.variantId===id?{...i,quantity:Math.min(100,quantity)}:i),requestId:null});},
  removeItem:async(id)=>{set({items:get().items.filter(i=>i.variantId!==id),requestId:null});},
  clearCart:()=>set({items:[],requestId:null,customer:null}),
  setCustomer:async(customer)=>{set({customer,requestId:null});},
  ensureRequestId:()=>{const existing=get().requestId;if(existing)return existing;const id=crypto.randomUUID();set({requestId:id});return id;},
  syncCart:async()=>{if(get().isSyncing||!get().items.length)return;set({isSyncing:true});try{
    const products=await Promise.all([...new Set(get().items.map(i=>i.product.node.handle))].map(handle=>fetchProduct({data:{handle}})));
    set({items:get().items.flatMap(i=>{const p=products.find(p=>p?.node.id===i.product.node.id);const v=p?.node.variants.edges.find(v=>v.node.id===i.variantId)?.node;if(!p||!v)return [];return [{...i,product:p,price:v.price,variantTitle:v.title,selectedOptions:v.selectedOptions}];})});
  }finally{set({isSyncing:false});}},
}),{name:'eletro-native-cart',storage:createJSONStorage(()=>localStorage),partialize:s=>({items:s.items,requestId:s.requestId})}));
