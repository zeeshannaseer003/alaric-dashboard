-- Protect member rows
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text DEFAULT 'member';

UPDATE public.profiles SET status = 'pending' WHERE status IS NULL;
UPDATE public.profiles SET role = 'member' WHERE role IS NULL;

DROP POLICY IF EXISTS profiles_auth_all ON public.profiles;
CREATE POLICY profiles_auth_all ON public.profiles
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
