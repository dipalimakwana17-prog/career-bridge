CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated;

CREATE POLICY "Users can read their own account"
ON public.users FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Employers can read applicant accounts"
ON public.users FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.jobs j ON j.job_id = a.job_id
    WHERE a.user_id = users.user_id AND j.employer_id = auth.uid()
  )
);
CREATE POLICY "Users can update their own account"
ON public.users FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can read their own roles"
ON public.user_roles FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can read their own profile"
ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Employers can read applicant profiles"
ON public.profiles FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.jobs j ON j.job_id = a.job_id
    WHERE a.user_id = profiles.user_id AND j.employer_id = auth.uid()
  )
);
CREATE POLICY "Users can create their own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anyone can view public company information"
ON public.companies FOR SELECT TO anon, authenticated
USING (true);
CREATE POLICY "Employers can create their company"
ON public.companies FOR INSERT TO authenticated
WITH CHECK (auth.uid() = owner_id AND public.has_role(auth.uid(), 'employer'));
CREATE POLICY "Employers can update their own company"
ON public.companies FOR UPDATE TO authenticated
USING (auth.uid() = owner_id AND public.has_role(auth.uid(), 'employer'))
WITH CHECK (auth.uid() = owner_id AND public.has_role(auth.uid(), 'employer'));
CREATE POLICY "Employers can delete their own company"
ON public.companies FOR DELETE TO authenticated
USING (auth.uid() = owner_id AND public.has_role(auth.uid(), 'employer'));

CREATE POLICY "Anyone can view active jobs"
ON public.jobs FOR SELECT TO anon, authenticated
USING (status = 'active');
CREATE POLICY "Employers can view their own jobs"
ON public.jobs FOR SELECT TO authenticated
USING (auth.uid() = employer_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Employers can create their own jobs"
ON public.jobs FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = employer_id
  AND public.has_role(auth.uid(), 'employer')
  AND EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.company_id = company_id AND c.owner_id = auth.uid()
  )
);
CREATE POLICY "Employers can update their own jobs"
ON public.jobs FOR UPDATE TO authenticated
USING (auth.uid() = employer_id AND public.has_role(auth.uid(), 'employer'))
WITH CHECK (
  auth.uid() = employer_id
  AND public.has_role(auth.uid(), 'employer')
  AND EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.company_id = company_id AND c.owner_id = auth.uid()
  )
);
CREATE POLICY "Employers can delete their own jobs"
ON public.jobs FOR DELETE TO authenticated
USING (auth.uid() = employer_id AND public.has_role(auth.uid(), 'employer'));

CREATE POLICY "Students can view their own applications"
ON public.applications FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Employers can view applications for their jobs"
ON public.applications FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.jobs j
    WHERE j.job_id = applications.job_id AND j.employer_id = auth.uid()
  )
);
CREATE POLICY "Students can apply to available jobs"
ON public.applications FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND public.has_role(auth.uid(), 'student')
  AND application_status = 'Pending'
  AND interview_at IS NULL
  AND EXISTS (
    SELECT 1 FROM public.jobs j
    WHERE j.job_id = applications.job_id
      AND j.status = 'active'
      AND j.deadline > now()
  )
);
CREATE POLICY "Students can withdraw their own applications"
ON public.applications FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND public.has_role(auth.uid(), 'student'))
WITH CHECK (auth.uid() = user_id AND application_status = 'Withdrawn');
CREATE POLICY "Employers can update applications for their jobs"
ON public.applications FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.jobs j
    WHERE j.job_id = applications.job_id AND j.employer_id = auth.uid()
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.jobs j
    WHERE j.job_id = applications.job_id AND j.employer_id = auth.uid()
  )
);

CREATE POLICY "Students can view their saved jobs"
ON public.saved_jobs FOR SELECT TO authenticated
USING (auth.uid() = user_id AND public.has_role(auth.uid(), 'student'));
CREATE POLICY "Students can save jobs"
ON public.saved_jobs FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'student'));
CREATE POLICY "Students can remove saved jobs"
ON public.saved_jobs FOR DELETE TO authenticated
USING (auth.uid() = user_id AND public.has_role(auth.uid(), 'student'));

CREATE POLICY "Users can read their own notifications"
ON public.notifications FOR SELECT TO authenticated
USING (auth.uid() = user_id);
CREATE POLICY "Users can mark their own notifications read"
ON public.notifications FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Employers can notify their applicants"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.jobs j ON j.job_id = a.job_id
    WHERE a.user_id = notifications.user_id AND j.employer_id = auth.uid()
  )
);

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT := lower(COALESCE(NEW.raw_user_meta_data ->> 'role', 'student'));
  assigned_role public.app_role;
  display_name TEXT := trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''));
  employer_company TEXT := trim(COALESCE(NEW.raw_user_meta_data ->> 'company_name', ''));
BEGIN
  IF requested_role NOT IN ('student', 'employer') THEN
    RAISE EXCEPTION 'Invalid registration role';
  END IF;
  assigned_role := requested_role::public.app_role;
  IF display_name = '' THEN
    display_name := split_part(COALESCE(NEW.email, 'New user'), '@', 1);
  END IF;
  INSERT INTO public.users (user_id, full_name, email)
  VALUES (NEW.id, display_name, COALESCE(NEW.email, ''));
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, assigned_role);
  INSERT INTO public.profiles (user_id)
  VALUES (NEW.id);
  IF assigned_role = 'employer' THEN
    IF employer_company = '' THEN
      employer_company := display_name || ' Company';
    END IF;
    INSERT INTO public.companies (owner_id, company_name)
    VALUES (NEW.id, employer_company);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE OR REPLACE FUNCTION public.guard_application_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'student') AND OLD.user_id = auth.uid() THEN
    IF NEW.application_status <> 'Withdrawn'
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.job_id IS DISTINCT FROM OLD.job_id
      OR NEW.resume_url IS DISTINCT FROM OLD.resume_url
      OR NEW.applied_at IS DISTINCT FROM OLD.applied_at
      OR NEW.interview_at IS DISTINCT FROM OLD.interview_at
      OR NEW.interview_mode IS DISTINCT FROM OLD.interview_mode THEN
      RAISE EXCEPTION 'Students can only withdraw their applications';
    END IF;
    RETURN NEW;
  END IF;

  IF public.has_role(auth.uid(), 'employer') AND EXISTS (
    SELECT 1 FROM public.jobs j
    WHERE j.job_id = OLD.job_id AND j.employer_id = auth.uid()
  ) THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.job_id IS DISTINCT FROM OLD.job_id
      OR NEW.resume_url IS DISTINCT FROM OLD.resume_url
      OR NEW.applied_at IS DISTINCT FROM OLD.applied_at THEN
      RAISE EXCEPTION 'Employers cannot change application ownership or candidate details';
    END IF;
    IF NEW.application_status NOT IN ('Pending', 'Reviewed', 'Shortlisted', 'Rejected', 'Accepted', 'Interview Scheduled') THEN
      RAISE EXCEPTION 'Invalid employer application status';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Not allowed to update this application';
END;
$$;
REVOKE ALL ON FUNCTION public.guard_application_update() FROM PUBLIC;
CREATE TRIGGER applications_guard_update
BEFORE UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.guard_application_update();

CREATE OR REPLACE FUNCTION public.notify_application_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  job_name TEXT;
BEGIN
  IF NEW.application_status IS DISTINCT FROM OLD.application_status
    AND auth.uid() IS DISTINCT FROM NEW.user_id THEN
    SELECT job_title INTO job_name FROM public.jobs WHERE job_id = NEW.job_id;
    INSERT INTO public.notifications (user_id, title, body)
    VALUES (
      NEW.user_id,
      'Application status updated',
      COALESCE(job_name, 'Your application') || ' is now ' || NEW.application_status || '.'
    );
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_application_status_change() FROM PUBLIC;
CREATE TRIGGER applications_notify_status
AFTER UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.notify_application_status_change();

CREATE OR REPLACE FUNCTION public.can_access_resume(storage_name TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, storage
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    (storage.foldername(storage_name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.applications a
      JOIN public.jobs j ON j.job_id = a.job_id
      WHERE a.resume_url = storage_name AND j.employer_id = auth.uid()
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_access_resume(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_resume(TEXT) TO authenticated;

CREATE POLICY "Students can upload their own resumes"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'resumes'
  AND public.has_role(auth.uid(), 'student')
  AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY "Students and hiring employers can read resumes"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resumes' AND public.can_access_resume(name));
CREATE POLICY "Students can update their own resumes"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Students can delete their own resumes"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Company logos can be read with signed links"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'company-logos');
CREATE POLICY "Employers can upload their company logos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'company-logos'
  AND public.has_role(auth.uid(), 'employer')
  AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY "Employers can update their company logos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Employers can delete their company logos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'company-logos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.get_admin_stats()
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  RETURN json_build_object(
    'users', (SELECT count(*) FROM public.users),
    'candidates', (SELECT count(*) FROM public.user_roles WHERE role = 'student'),
    'recruiters', (SELECT count(*) FROM public.user_roles WHERE role = 'employer'),
    'jobs', (SELECT count(*) FROM public.jobs),
    'applications', (SELECT count(*) FROM public.applications),
    'companies', (SELECT count(*) FROM public.companies)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.get_admin_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_stats() TO authenticated;
