CREATE TYPE public.app_role AS ENUM ('passageiro','operador','admin');
CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL,
 operator_id uuid REFERENCES public.operators(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (user_id, role, operator_id)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_user_id AND role=_role) $$;
CREATE OR REPLACE FUNCTION public.is_operator_of(_user_id uuid, _operator uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_user_id AND role='operador' AND operator_id=_operator) $$;
CREATE OR REPLACE FUNCTION public.trip_operator(_route uuid, _vessel uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT r.operator_id FROM routes r JOIN vessels v ON v.id=_vessel AND v.operator_id=r.operator_id WHERE r.id=_route $$;

CREATE POLICY roles_own_read ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));

INSERT INTO public.user_roles(user_id,role) SELECT id,'passageiro' FROM auth.users ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  insert into public.profiles (id, nome) values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1))) on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'passageiro') on conflict do nothing;
  return new;
end; $$;

GRANT INSERT, UPDATE, DELETE ON public.vessels, public.trips TO authenticated;
CREATE POLICY operador_vessels_insert ON public.vessels FOR INSERT TO authenticated WITH CHECK (public.is_operator_of(auth.uid(),operator_id));
CREATE POLICY operador_vessels_update ON public.vessels FOR UPDATE TO authenticated USING (public.is_operator_of(auth.uid(),operator_id)) WITH CHECK (public.is_operator_of(auth.uid(),operator_id));
CREATE POLICY operador_vessels_delete ON public.vessels FOR DELETE TO authenticated USING (public.is_operator_of(auth.uid(),operator_id));
CREATE POLICY operador_trips_read ON public.trips FOR SELECT TO authenticated USING (public.is_operator_of(auth.uid(),public.trip_operator(route_id,vessel_id)));
CREATE POLICY operador_trips_insert ON public.trips FOR INSERT TO authenticated WITH CHECK (public.is_operator_of(auth.uid(),public.trip_operator(route_id,vessel_id)));
CREATE POLICY operador_trips_update ON public.trips FOR UPDATE TO authenticated USING (public.is_operator_of(auth.uid(),public.trip_operator(route_id,vessel_id))) WITH CHECK (public.is_operator_of(auth.uid(),public.trip_operator(route_id,vessel_id)));
CREATE POLICY operador_trips_delete ON public.trips FOR DELETE TO authenticated USING (public.is_operator_of(auth.uid(),public.trip_operator(route_id,vessel_id)) AND NOT EXISTS(SELECT 1 FROM public.bookings b WHERE b.trip_id=trips.id));

DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['operators','ports','routes','vessels','trips','fares','free_pass_rules'] LOOP
  EXECUTE format('GRANT INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  EXECUTE format('CREATE POLICY admin_all ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(),''admin'')) WITH CHECK (public.has_role(auth.uid(),''admin''))', t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['bookings','tickets','payments','user_roles'] LOOP
  EXECUTE format('CREATE POLICY admin_read ON public.%I FOR SELECT TO authenticated USING (public.has_role(auth.uid(),''admin''))', t);
 END LOOP;
END $$;