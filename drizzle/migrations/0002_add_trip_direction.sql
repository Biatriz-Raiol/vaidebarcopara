ALTER TABLE public.viagens ADD COLUMN sentido text NOT NULL DEFAULT 'ida';
ALTER TABLE public.viagens ADD CONSTRAINT viagens_sentido_check CHECK (sentido IN ('ida','volta'));
COMMENT ON COLUMN public.viagens.sentido IS 'ida = saindo de Belém rumo ao destino; volta = saindo do destino rumo a Belém';