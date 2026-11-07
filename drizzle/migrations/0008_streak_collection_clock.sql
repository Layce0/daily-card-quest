ALTER TABLE public.user_streaks ADD COLUMN last_collection_at timestamptz;
UPDATE public.user_streaks SET last_collection_at=updated_at WHERE last_collection_at IS NULL;
COMMENT ON COLUMN public.user_streaks.last_collection_at IS 'Timestamp of the daily streak collection only; inventory and shield updates must not restart the 36-hour window.';