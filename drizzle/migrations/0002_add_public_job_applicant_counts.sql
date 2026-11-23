CREATE OR REPLACE FUNCTION public.job_applicant_count(_job_id UUID)
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*) FROM public.applications
  WHERE job_id = _job_id AND application_status <> 'Withdrawn';
$$;
REVOKE ALL ON FUNCTION public.job_applicant_count(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.job_applicant_count(UUID) TO anon, authenticated;
