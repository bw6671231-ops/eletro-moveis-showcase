import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { productEditorSchema, productTransition } from './admin-products';
import { nativeAdminProduct } from './native-store';
export const listAdminProducts=createServerFn({method:'GET'}).inputValidator((d:unknown)=>z.object({excluded:z.boolean(),search:z.string().max(200),cursor:z.string().regex(/^\d+$/).nullable()}).parse(d)).handler(async({data})=>{
  setResponseHeader('Cache-Control','no-store');
  const {requireProductAdmin}=await import('./admin-session.server');await requireProductAdmin(process.env['SESSION_SECRET']!);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const offset=Number(data.cursor??0);
  let q=supabaseAdmin.from('store_products').select('*, store_variants(*)').in('status',data.excluded?['ARCHIVED']:['ACTIVE','DRAFT']).order('updated_at',{ascending:false}).order('id').range(offset,offset+25);
  const search=data.search.replace(/[%_]/g,'').trim();if(search)q=q.ilike('title',`%${search}%`);
  const {data:rows,error}=await q;if(error)throw new Error('Não foi possível carregar os produtos.');
  return {configured:true,products:(rows??[]).slice(0,25).map(nativeAdminProduct),hasNextPage:(rows?.length??0)>25,endCursor:String(offset+25)};
});
export const getAdminProduct=createServerFn({method:'GET'}).inputValidator((d:unknown)=>z.object({id:z.string().uuid()}).parse(d)).handler(async({data})=>{
  setResponseHeader('Cache-Control','no-store');
  const {requireProductAdmin}=await import('./admin-session.server');await requireProductAdmin(process.env['SESSION_SECRET']!);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:row,error}=await supabaseAdmin.from('store_products').select('*, store_variants(*)').eq('id',data.id).neq('status','ARCHIVED').maybeSingle();
  if(error||!row)throw new Error('Produto indisponível. Restaure em Excluídos.');return nativeAdminProduct(row);
});
export const saveAdminProduct=createServerFn({method:'POST'}).inputValidator((d:unknown)=>productEditorSchema.parse(d)).handler(async({data})=>{
  const {requireProductAdmin}=await import('./admin-session.server');await requireProductAdmin(process.env['SESSION_SECRET']!);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const result=data.id ? await supabaseAdmin.rpc('save_store_product',{p_id:data.id,p_data:data}) : await supabaseAdmin.rpc('create_store_product',{p_data:data});
  if(result.error||!result.data)throw new Error('Não foi possível salvar o produto. Confira os dados e tente novamente.');
  return {id:result.data,warning:null};
});
export const changeProductStatus=createServerFn({method:'POST'}).inputValidator((d:unknown)=>z.object({id:z.string().uuid(),action:z.enum(['exclude','restore'])}).parse(d)).handler(async({data})=>{
  const {requireProductAdmin}=await import('./admin-session.server');await requireProductAdmin(process.env['SESSION_SECRET']!);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:row,error}=await supabaseAdmin.from('store_products').update({status:productTransition(data.action),updated_at:new Date().toISOString()}).eq('id',data.id).in('status',data.action==='restore'?['ARCHIVED']:['ACTIVE','DRAFT']).select('id').maybeSingle();
  if(error||!row)throw new Error('Não foi possível alterar o produto.');return {ok:true};
});
