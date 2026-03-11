
-- Support messages table for user-admin chat
CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  message text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- Users can view their own conversations, admins can view all
CREATE POLICY "Users can view own support messages" ON public.support_messages
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Users and admins can send messages
CREATE POLICY "Users can send support messages" ON public.support_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    (auth.uid() = user_id AND auth.uid() = sender_id AND is_admin = false)
    OR (has_role(auth.uid(), 'admin') AND auth.uid() = sender_id AND is_admin = true)
  );

-- Enable realtime for support messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;
