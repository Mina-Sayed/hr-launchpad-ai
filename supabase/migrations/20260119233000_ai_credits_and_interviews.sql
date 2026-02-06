-- AI credits consumption RPC + interview questions storage + client error events

-- =============================================
-- INTERVIEW QUESTIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS public.interview_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  candidate_id UUID REFERENCES public.candidates(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  questions TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view interview questions in their companies"
  ON public.interview_questions FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "Recruiters+ can create interview questions"
  ON public.interview_questions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_min_role_in_company(auth.uid(), company_id, 'RECRUITER')
    AND created_by = auth.uid()
  );

CREATE POLICY "Recruiters+ can update interview questions"
  ON public.interview_questions FOR UPDATE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'RECRUITER'));

CREATE POLICY "HR Managers+ can delete interview questions"
  ON public.interview_questions FOR DELETE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'HR_MANAGER'));

CREATE TRIGGER update_interview_questions_updated_at
  BEFORE UPDATE ON public.interview_questions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_interview_questions_company_id
  ON public.interview_questions(company_id);

CREATE INDEX IF NOT EXISTS idx_interview_questions_candidate_id
  ON public.interview_questions(candidate_id);

CREATE INDEX IF NOT EXISTS idx_interview_questions_job_id
  ON public.interview_questions(job_id);

-- =============================================
-- CLIENT ERROR EVENTS (lightweight observability)
-- =============================================
CREATE TABLE IF NOT EXISTS public.client_error_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  stack TEXT,
  component_stack TEXT,
  path TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.client_error_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can insert client errors"
  ON public.client_error_events FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view their own client errors"
  ON public.client_error_events FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- =============================================
-- CREDIT CONSUMPTION RPC
-- =============================================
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
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  IF auth.uid() <> _user_id THEN
    RAISE EXCEPTION 'user_mismatch';
  END IF;

  IF NOT public.is_member_of_company(auth.uid(), _company_id) THEN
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
    _user_id,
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
