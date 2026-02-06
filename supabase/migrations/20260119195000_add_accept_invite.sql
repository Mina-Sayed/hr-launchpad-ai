-- Allow authenticated users to accept invites via token and join a company

CREATE OR REPLACE FUNCTION public.accept_invite(invite_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  invite_record public.invites;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT * INTO invite_record
  FROM public.invites
  WHERE token = invite_token
    AND status = 'PENDING'
    AND expires_at > now()
  LIMIT 1;

  IF invite_record.id IS NULL THEN
    RAISE EXCEPTION 'invalid or expired invite';
  END IF;

  INSERT INTO public.memberships (user_id, company_id, role)
  VALUES (auth.uid(), invite_record.company_id, invite_record.role)
  ON CONFLICT (user_id, company_id) DO NOTHING;

  UPDATE public.invites
  SET status = 'ACCEPTED',
      accepted_at = now()
  WHERE id = invite_record.id;

  RETURN invite_record.company_id;
END;
$$;
