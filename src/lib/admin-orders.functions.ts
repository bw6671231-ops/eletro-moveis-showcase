import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { nativeAdminOrder } from './native-store';
export const listAdminOrders=createServerFn({method:'GET'}).inputValidator((d:unknown)=>z.object({search:z.string().max(200),status:z.enum(['all','pending','paid','unfulfilled','cancelled']),cursor:z.string().regex(/^\d+$/).nullable()}).parse(d)).handler(async({data})=>{
  setResponseHeader('Cache-Control','no-store');
  const {requireProductAdmin}=await import('./admin-session.server');await requireProductAdmin(process.env['SESSION_SECRET']!);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const offset=Number(data.cursor??0);
  let q=supabaseAdmin.from('store_orders').select('*').order('created_at',{ascending:false}).order('id').range(offset,offset+20);
  if(data.status==='cancelled')q=q.not('cancelled_at','is',null);
  else if(data.status!=='all'){q=q.is('cancelled_at',null);if(data.status==='pending'||data.status==='paid')q=q.eq('payment_status',data.status==='paid'?'PAID':'PENDING');else q=q.eq('fulfillment_status','UNFULFILLED');}
  const search=data.search.trim().replace(/[%_]/g,'');
  if(search){if(/^#?\d+$/.test(search))q=q.eq('number',Number(search.replace('#','')));else q=q.ilike('customer->>name',`%${search}%`);}
  const {data:rows,error}=await q;if(error)throw new Error('Não foi possível carregar os pedidos.');
  return {configured:true,orders:(rows??[]).slice(0,20).map(nativeAdminOrder),hasNextPage:(rows?.length??0)>20,endCursor:String(offset+20)};
});
export const updateAdminOrder=createServerFn({method:'POST'}).inputValidator((d:unknown)=>z.object({id:z.string().uuid(),action:z.enum(['paid','preparing','sent','cancel'])}).parse(d)).handler(async({data})=>{
  setResponseHeader('Cache-Control','no-store');
  const {requireProductAdmin}=await import('./admin-session.server');await requireProductAdmin(process.env['SESSION_SECRET']!);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {error}=await supabaseAdmin.rpc('update_store_order',{p_id:data.id,p_action:data.action});if(error)throw new Error('Não foi possível atualizar o pedido.');return {ok:true};
});
