CREATE OR REPLACE FUNCTION public.create_store_product(p_data jsonb) RETURNS uuid LANGUAGE sql SET search_path=public AS $$ SELECT public.save_store_product(NULL::uuid,p_data); $$;
REVOKE ALL ON FUNCTION public.create_store_product(jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_store_product(jsonb) TO service_role;