import { createServerFn } from '@tanstack/react-start';
import { getRequestIP, setResponseHeader, useSession } from '@tanstack/react-start/server';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { orderSubmissionSchema } from './native-store';

export const prepareOrder = createServerFn({ method: 'POST' }).handler(async () => {
  setResponseHeader('Cache-Control','no-store');
  const session=await useSession<{ key?:string }>({password:process.env['SESSION_SECRET']!,name:'eletro-customer',maxAge:60*60*24,cookie:{httpOnly:true,secure:true,sameSite:'lax',path:'/'}});
  if(!session.data.key)await session.update({key:crypto.randomUUID()});
  return {ready:true};
});
export const submitOrder=createServerFn({method:'POST'}).inputValidator((d:unknown)=>orderSubmissionSchema.parse(d)).handler(async({data})=>{
  setResponseHeader('Cache-Control','no-store');
  const session=await useSession<{key?:string}>({password:process.env['SESSION_SECRET']!,name:'eletro-customer',maxAge:60*60*24,cookie:{httpOnly:true,secure:true,sameSite:'lax',path:'/'}});
  if(!session.data.key)throw new Error('Abra novamente o carrinho para enviar seu pedido.');
  const ip=getRequestIP()??session.data.key;
  const limit=createHash('sha256').update(`${process.env['SESSION_SECRET']!}:${ip}`).digest('hex');
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:receipt,error}=await supabaseAdmin.rpc('submit_store_order',{p_session:session.data.key,p_request:data.requestId,p_customer:data.customer,p_lines:data.lines,p_limit:limit});
  if(error){
    const safe=['Estoque insuficiente','Produto indisponível','Muitos pedidos','Quantidade inválida','Carrinho inválido'];
    throw new Error(safe.some(m=>error.message.startsWith(m))?error.message:'Não foi possível enviar o pedido. Tente novamente.');
  }
  return z.object({number:z.coerce.number(),total:z.coerce.number()}).parse(receipt);
});
