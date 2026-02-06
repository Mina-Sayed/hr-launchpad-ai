-- Restore consume_credits support for both authenticated and service_role callers.
-- This migration intentionally supersedes prior variants to avoid function drift.

CREATE OR REPLACE FUNCTION public.consume_credits(
  _company_id uuid,
  _user_id uuid,
  _action_type text,
  _credits integer,
  _input_tokens integer DEFAULT NULL::integer,
  _output_tokens integer DEFAULT NULL::integer,
  _estimated_cost_usd numeric DEFAULT NULL::numeric,
  _provider text DEFAULT 'lovable-ai'::text,
  _model text DEFAULT 'unknown'::text,
  _latency_ms integer DEFAULT NULL::integer,
  _metadata jsonb DEFAULT NULL::jsonb
)
RETURNS TABLE(ok boolean, credits_remaining integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  current_credits integer;
  current_role text;
  effective_user_id uuid;
BEGIN
  current_role := auth.role();
  effective_user_id := auth.uid();

  IF _company_id IS NULL THEN
    RAISE EXCEPTION 'company_missing';
  END IF;

  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'user_missing';
  END IF;

  IF _credits IS NULL OR _credits <= 0 THEN
    RAISE EXCEPTION 'invalid_credits';
  END IF;

  IF effective_user_id IS NULL THEN
    IF current_role <> 'service_role' THEN
      RAISE EXCEPTION 'not_authenticated';
    END IF;
    effective_user_id := _user_id;
  ELSIF effective_user_id <> _user_id THEN
    RAISE EXCEPTION 'user_mismatch';
  END IF;

  IF NOT public.is_member_of_company(effective_user_id, _company_id) THEN
    RAISE EXCEPTION 'not_member';
  END IF;

  SELECT cb.credits_remaining
    INTO current_credits
    FROM public.credit_balances AS cb
   WHERE cb.company_id = _company_id
   FOR UPDATE;

  IF current_credits IS NULL THEN
    RAISE EXCEPTION 'credits_not_found';
  END IF;

  IF current_credits < _credits THEN
    RETURN QUERY SELECT false, current_credits;
    RETURN;
  END IF;

  UPDATE public.credit_balances AS cb
     SET credits_remaining = cb.credits_remaining - _credits,
         credits_used_this_period = cb.credits_used_this_period + _credits
   WHERE cb.company_id = _company_id
   RETURNING cb.credits_remaining INTO current_credits;

  INSERT INTO public.ai_usage_events (
    company_id,
    user_id,
    action_type,
    credits_used,
    input_tokens,
    output_tokens,
    estimated_cost_usd,
    provider,
    model,
    latency_ms,
    metadata
  ) VALUES (
    _company_id,
    effective_user_id,
    _action_type,
    _credits,
    _input_tokens,
    _output_tokens,
    _estimated_cost_usd,
    _provider,
    _model,
    _latency_ms,
    _metadata
  );

  RETURN QUERY SELECT true, current_credits;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.consume_credits(
  uuid,
  uuid,
  text,
  integer,
  integer,
  integer,
  numeric,
  text,
  text,
  integer,
  jsonb
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.consume_credits(
  uuid,
  uuid,
  text,
  integer,
  integer,
  integer,
  numeric,
  text,
  text,
  integer,
  jsonb
) TO service_role;
