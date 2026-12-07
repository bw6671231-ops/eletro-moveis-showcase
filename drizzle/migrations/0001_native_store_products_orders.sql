CREATE TABLE public.store_products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), handle text NOT NULL UNIQUE, title text NOT NULL,
 status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('ACTIVE','DRAFT','ARCHIVED')),
 data jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.store_products TO anon, authenticated;
GRANT ALL ON public.store_products TO service_role;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active products public" ON public.store_products FOR SELECT TO anon, authenticated USING (status = 'ACTIVE');
CREATE INDEX store_products_status_updated_idx ON public.store_products(status, updated_at DESC);
CREATE TABLE public.store_variants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES public.store_products(id),
 data jsonb NOT NULL DEFAULT '{}'::jsonb, price numeric(12,2) NOT NULL CHECK(price > 0), stock integer NOT NULL DEFAULT 0 CHECK(stock >= 0), enabled boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.store_variants TO anon, authenticated;
GRANT ALL ON public.store_variants TO service_role;
ALTER TABLE public.store_variants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active variants public" ON public.store_variants FOR SELECT TO anon, authenticated USING (enabled AND product_id IN (SELECT id FROM public.store_products WHERE status = 'ACTIVE'));
CREATE INDEX store_variants_product_idx ON public.store_variants(product_id);
CREATE TABLE public.store_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 session_key text NOT NULL, request_id uuid NOT NULL, customer jsonb NOT NULL, items jsonb NOT NULL,
 total numeric(12,2) NOT NULL, payment_status text NOT NULL DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING','PAID')),
 fulfillment_status text NOT NULL DEFAULT 'UNFULFILLED' CHECK(fulfillment_status IN ('UNFULFILLED','IN_PROGRESS','FULFILLED')),
 cancelled_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(session_key, request_id)
);
GRANT ALL ON public.store_orders TO service_role;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX store_orders_created_idx ON public.store_orders(created_at DESC);
CREATE TABLE public.store_order_limits (key text PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(), count integer NOT NULL DEFAULT 0);
GRANT ALL ON public.store_order_limits TO service_role;
ALTER TABLE public.store_order_limits ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.save_store_product(p_id uuid, p_data jsonb) RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE product uuid; v jsonb; vid uuid; kept uuid[] := '{}';
BEGIN
 IF p_id IS NULL THEN
  product := gen_random_uuid();
  INSERT INTO store_products(id, handle, title, status, data) VALUES(product, product::text, p_data->>'title', p_data->>'status', p_data - 'variants' - 'id');
 ELSE
  SELECT id INTO product FROM store_products WHERE id = p_id AND status <> 'ARCHIVED' FOR UPDATE;
  IF product IS NULL THEN RAISE EXCEPTION 'Produto indisponível. Restaure em Excluídos.'; END IF;
  UPDATE store_products SET title=p_data->>'title', status=p_data->>'status', data=p_data - 'variants' - 'id', updated_at=now() WHERE id=product;
 END IF;
 FOR v IN SELECT value FROM jsonb_array_elements(p_data->'variants') LOOP
  IF v->>'id' IS NOT NULL THEN
   vid := (v->>'id')::uuid;
   IF NOT EXISTS(SELECT 1 FROM store_variants WHERE id=vid AND product_id=product) THEN RAISE EXCEPTION 'Variação inválida.'; END IF;
   UPDATE store_variants SET data=v - 'stock' - 'price' - 'id', price=(v->>'price')::numeric, stock=(v->>'stock')::integer, enabled=true WHERE id=vid;
  ELSE
   vid := gen_random_uuid();
   INSERT INTO store_variants(id, product_id, data, price, stock) VALUES(vid, product, v - 'stock' - 'price' - 'id', (v->>'price')::numeric, (v->>'stock')::integer);
  END IF;
  kept := array_append(kept, vid);
 END LOOP;
 UPDATE store_variants SET enabled=false WHERE product_id=product AND NOT(id=ANY(kept));
 RETURN product;
END $$;
REVOKE ALL ON FUNCTION public.save_store_product(uuid,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_store_product(uuid,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.submit_store_order(p_session text, p_request uuid, p_customer jsonb, p_lines jsonb, p_limit text) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE existing store_orders; result store_orders; line record; variant store_variants; product store_products; snapshots jsonb := '[]'; amount numeric := 0; hits integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_session,0));
 SELECT * INTO existing FROM store_orders WHERE session_key=p_session AND request_id=p_request;
 IF FOUND THEN RETURN jsonb_build_object('number',existing.number,'total',existing.total); END IF;
 INSERT INTO store_order_limits(key,count) VALUES(p_limit,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN store_order_limits.started_at < now()-interval '1 hour' THEN 1 ELSE store_order_limits.count+1 END, started_at=CASE WHEN store_order_limits.started_at < now()-interval '1 hour' THEN now() ELSE store_order_limits.started_at END RETURNING count INTO hits;
 IF hits > 5 THEN RAISE EXCEPTION 'Muitos pedidos enviados. Tente novamente mais tarde.'; END IF;
 IF jsonb_array_length(p_lines)<1 OR jsonb_array_length(p_lines)>100 THEN RAISE EXCEPTION 'Carrinho inválido.'; END IF;
 FOR line IN SELECT (value->>'variantId')::uuid AS id, sum((value->>'quantity')::integer)::integer AS quantity FROM jsonb_array_elements(p_lines) GROUP BY 1 ORDER BY 1 LOOP
  IF line.quantity < 1 OR line.quantity > 100 THEN RAISE EXCEPTION 'Quantidade inválida.'; END IF;
  SELECT * INTO variant FROM store_variants WHERE id=line.id AND enabled FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Produto indisponível. Atualize o carrinho.'; END IF;
  SELECT * INTO product FROM store_products WHERE id=variant.product_id FOR UPDATE;
  IF product.status <> 'ACTIVE' THEN RAISE EXCEPTION 'Produto indisponível. Atualize o carrinho.'; END IF;
  IF variant.stock < line.quantity THEN RAISE EXCEPTION 'Estoque insuficiente para %. Atualize o carrinho.',product.title; END IF;
  UPDATE store_variants SET stock=stock-line.quantity WHERE id=variant.id;
  amount := amount + variant.price*line.quantity;
  snapshots := snapshots || jsonb_build_array(jsonb_build_object('id',variant.id,'title',product.title,'variantTitle',concat_ws(' / ',variant.data->>'color',nullif(variant.data->>'size',''),nullif(variant.data->>'model','')),'sku',variant.data->>'sku','quantity',line.quantity,'price',variant.price));
 END LOOP;
 INSERT INTO store_orders(session_key,request_id,customer,items,total) VALUES(p_session,p_request,p_customer,snapshots,amount) RETURNING * INTO result;
 RETURN jsonb_build_object('number',result.number,'total',result.total);
END $$;
REVOKE ALL ON FUNCTION public.submit_store_order(text,uuid,jsonb,jsonb,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_store_order(text,uuid,jsonb,jsonb,text) TO service_role;
CREATE OR REPLACE FUNCTION public.update_store_order(p_id uuid,p_action text) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE o store_orders; line jsonb;
BEGIN
 SELECT * INTO o FROM store_orders WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado.'; END IF;
 IF o.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Pedido já cancelado.'; END IF;
 IF p_action='cancel' THEN
  FOR line IN SELECT value FROM jsonb_array_elements(o.items) ORDER BY value->>'id' LOOP
   UPDATE store_variants SET stock=stock+(line->>'quantity')::integer WHERE id=(line->>'id')::uuid;
  END LOOP;
  UPDATE store_orders SET cancelled_at=now() WHERE id=p_id;
 ELSIF p_action='paid' THEN UPDATE store_orders SET payment_status='PAID' WHERE id=p_id;
 ELSIF p_action='preparing' THEN UPDATE store_orders SET fulfillment_status='IN_PROGRESS' WHERE id=p_id;
 ELSIF p_action='sent' THEN UPDATE store_orders SET fulfillment_status='FULFILLED' WHERE id=p_id;
 ELSE RAISE EXCEPTION 'Ação inválida.'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.update_store_order(uuid,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.update_store_order(uuid,text) TO service_role;