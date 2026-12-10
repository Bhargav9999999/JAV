CREATE TABLE public.publish_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL CHECK (platform IN ('youtube', 'instagram')),
    video_url TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    tags TEXT[] DEFAULT '{}',
    privacy TEXT DEFAULT 'unlisted' CHECK (privacy IN ('public', 'unlisted', 'private')),
    status TEXT NOT NULL DEFAULT 'awaiting_approval' CHECK (status IN (
        'awaiting_approval', 'approved', 'executing', 'completed', 'failed', 'rejected'
    )),
    external_id TEXT,
    error_message TEXT,
    executed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.publish_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own publish jobs" ON public.publish_jobs
    FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);