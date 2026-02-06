-- Allow service role to consume credits when a user_id is provided

CREATE OR REPLACE FUNCTION public.consume_credits(
  _company_id UUID,
  _user_id UUID,
  _action_type TEXT,
  _credits INTEGER,
  _input_tokens INTEGER DEFAULT NULL,
  _output_tokens INTEGER DEFAULT NULL,
  _estimated_cost_usd DECIMAL DEFAULT NULL,
  _provider TEXT DEFAULT 'lovable-ai',
  _model TEXT DEFAULT 'unknown',
  _latency_ms INTEGER DEFAULT NULL,
  _metadata JSONB DEFAULT NULL
)
RETURNS TABLE(ok BOOLEAN, credits_remaining INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_credits INTEGER;
  current_role TEXT;
  effective_user_id UUID;
BEGIN
  current_role := auth.role();
  effective_user_id := auth.uid();

  IF effective_user_id IS NULL THEN
    IF current_role <> 'service_role' THEN
      RAISE EXCEPTION 'not_authenticated';
    END IF;

    IF _user_id IS NULL THEN
      RAISE EXCEPTION 'user_missing';
    END IF;

    effective_user_id := _user_id;
  END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() <> _user_id THEN
    RAISE EXCEPTION 'user_mismatch';
  END IF;

  IF NOT public.is_member_of_company(effective_user_id, _company_id) THEN
    RAISE EXCEPTION 'not_member';
  END IF;

  SELECT credits_remaining
    INTO current_credits
    FROM public.credit_balances
   WHERE company_id = _company_id
   FOR UPDATE;

  IF current_credits IS NULL THEN
    RAISE EXCEPTION 'credits_not_found';
  END IF;

  IF current_credits < _credits THEN
    RETURN QUERY SELECT false, current_credits;
    RETURN;
  END IF;

  UPDATE public.credit_balances
     SET credits_remaining = credits_remaining - _credits,
         credits_used_this_period = credits_used_this_period + _credits
   WHERE company_id = _company_id
   RETURNING credits_remaining INTO current_credits;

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
$$;

GRANT EXECUTE ON FUNCTION public.consume_credits(
  UUID,
  UUID,
  TEXT,
  INTEGER,
  INTEGER,
  INTEGER,
  DECIMAL,
  TEXT,
  TEXT,
  INTEGER,
  JSONB
) TO authenticated;
