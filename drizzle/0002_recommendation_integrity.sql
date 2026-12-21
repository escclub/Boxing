CREATE OR REPLACE FUNCTION enforce_recommendation_assignment_shape()
RETURNS trigger AS $$
DECLARE
  assignment_count integer;
BEGIN
  SELECT count(*) INTO assignment_count
  FROM recommended_assignments
  WHERE allocation_run_id = NEW.allocation_run_id;

  IF assignment_count <> 6 THEN
    RAISE EXCEPTION 'A completed recommendation must contain exactly six assignments';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER recommended_assignment_shape_trigger
AFTER INSERT OR UPDATE ON recommended_assignments
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION enforce_recommendation_assignment_shape();
