CREATE OR REPLACE FUNCTION public.bulk_update_question_answers(payload jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec record;
  cnt integer := 0;
BEGIN
  FOR rec IN SELECT (value->>'id')::uuid AS id, value->'answers' AS answers FROM jsonb_array_elements(payload) LOOP
    UPDATE public.questions SET answers = rec.answers WHERE id = rec.id;
    IF FOUND THEN cnt := cnt + 1; END IF;
  END LOOP;
  RETURN cnt;
END;
$$;

REVOKE ALL ON FUNCTION public.bulk_update_question_answers(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bulk_update_question_answers(jsonb) TO postgres, service_role;