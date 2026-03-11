
-- Support chats table for conversation-level metadata
CREATE TABLE public.support_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  claimed_by uuid,
  is_locked boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.support_chats ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins can manage support chats"
  ON public.support_chats FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Moderators can view unclaimed or own claimed chats
CREATE POLICY "Moderators can view available chats"
  ON public.support_chats FOR SELECT
  TO authenticated
  USING (
    has_role(auth.uid(), 'moderator'::app_role)
    AND (claimed_by IS NULL OR claimed_by = auth.uid())
  );

-- Moderators can claim unclaimed chats
CREATE POLICY "Moderators can claim chats"
  ON public.support_chats FOR UPDATE
  TO authenticated
  USING (
    has_role(auth.uid(), 'moderator'::app_role)
    AND (claimed_by IS NULL OR claimed_by = auth.uid())
  )
  WITH CHECK (
    has_role(auth.uid(), 'moderator'::app_role)
  );

-- Allow admins to delete support messages
CREATE POLICY "Admins can delete support messages"
  ON public.support_messages FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to update support messages  
CREATE POLICY "Admins can update support messages"
  ON public.support_messages FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow moderators to view messages for their claimed chats
CREATE POLICY "Moderators can view claimed chat messages"
  ON public.support_messages FOR SELECT
  TO authenticated
  USING (
    has_role(auth.uid(), 'moderator'::app_role)
    AND EXISTS (
      SELECT 1 FROM public.support_chats sc
      WHERE sc.user_id = support_messages.user_id
      AND sc.claimed_by = auth.uid()
    )
  );

-- Allow moderators to send messages in claimed chats
CREATE POLICY "Moderators can send in claimed chats"
  ON public.support_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'moderator'::app_role)
    AND auth.uid() = sender_id
    AND is_admin = true
    AND EXISTS (
      SELECT 1 FROM public.support_chats sc
      WHERE sc.user_id = support_messages.user_id
      AND sc.claimed_by = auth.uid()
    )
  );

-- Allow admins to manage user roles (insert/update/delete)
CREATE POLICY "Admins can insert user roles"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update user roles"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete user roles"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
