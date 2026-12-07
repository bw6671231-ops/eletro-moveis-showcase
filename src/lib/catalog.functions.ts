import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { nativePublicProduct } from './native-store';

export const fetchProducts = createServerFn({ method: 'GET' }).inputValidator((d: unknown) => z.object({ search: z.string().max(200) }).parse(d)).handler(async ({ data }) => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const client = createClient<Database>(process.env['SUPABASE_URL']!, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
  let query = client.from('store_products').select('*, store_variants(*)').eq('status','ACTIVE').order('updated_at',{ ascending:false }).order('id').limit(100);
  const search = data.search.replace(/[%_]/g,'').trim();
  if (search) query = query.ilike('title',`%${search}%`);
  const { data: rows, error } = await query;
  if (error) throw new Error('Não foi possível carregar o catálogo.');
  return (rows ?? []).map(nativePublicProduct);
});
export const fetchProduct = createServerFn({ method:'GET' }).inputValidator((d:unknown) => z.object({ handle:z.string().max(200) }).parse(d)).handler(async ({ data }) => {
  const key=process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const client=createClient<Database>(process.env['SUPABASE_URL']!,key,{ auth:{ persistSession:false,autoRefreshToken:false },global:{ fetch:(input,init)=>{ const h=new Headers(init?.headers); if(key.startsWith('sb_')&&h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h}); } } });
  const { data:row,error }=await client.from('store_products').select('*, store_variants(*)').eq('handle',data.handle).eq('status','ACTIVE').maybeSingle();
  if(error)throw new Error('Não foi possível carregar o produto.');
  return row ? nativePublicProduct(row) : null;
});
