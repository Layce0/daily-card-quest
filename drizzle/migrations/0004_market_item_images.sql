CREATE TABLE public.market_item_images (
  item_id text PRIMARY KEY,
  image_url text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.market_item_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.market_item_images TO authenticated;
GRANT ALL ON public.market_item_images TO service_role;

ALTER TABLE public.market_item_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read market item images"
ON public.market_item_images
FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Admins can insert market item images"
ON public.market_item_images
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update market item images"
ON public.market_item_images
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete market item images"
ON public.market_item_images
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));