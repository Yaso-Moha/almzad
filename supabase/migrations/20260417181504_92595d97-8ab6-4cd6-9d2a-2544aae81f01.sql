-- Scale min_count by difficulty so higher bids require more answers
UPDATE public.questions SET min_count = 3 WHERE difficulty = 200;
UPDATE public.questions SET min_count = 5 WHERE difficulty = 400;
UPDATE public.questions SET min_count = 7 WHERE difficulty = 600;