INSERT INTO "clubs" ("slug", "name", "description", "available") VALUES
  ('arsenal', 'Arsenal', 'London club', true),
  ('chelsea', 'Chelsea', 'London club', true),
  ('liverpool', 'Liverpool', 'Liverpool club', true),
  ('man-city', 'Manchester City', 'Manchester club', true),
  ('man-united', 'Manchester United', 'Manchester club', true),
  ('tottenham', 'Tottenham Hotspur', 'London club', true)
ON CONFLICT ("slug") DO NOTHING;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_team_registration_shape()
RETURNS trigger AS $$
DECLARE
  squad_count integer;
  preference_count integer;
BEGIN
  IF NEW.status NOT IN ('submitted', 'accepted', 'waitlisted', 'rejected') THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO squad_count FROM players WHERE team_id = NEW.id;
  IF squad_count < 6 OR squad_count > 10 THEN
    RAISE EXCEPTION 'A submitted team must contain between 6 and 10 players';
  END IF;

  SELECT count(*) INTO preference_count
  FROM team_club_preferences
  WHERE team_id = NEW.id;
  IF preference_count <> 6 THEN
    RAISE EXCEPTION 'A submitted team must rank exactly six clubs';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER teams_registration_shape_trigger
AFTER INSERT OR UPDATE ON teams
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION enforce_team_registration_shape();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_confirmed_team_limit()
RETURNS trigger AS $$
DECLARE
  confirmed_count integer;
BEGIN
  IF NEW.confirmed_for_allocation THEN
    SELECT count(*) INTO confirmed_count
    FROM teams
    WHERE confirmed_for_allocation = true;
    IF confirmed_count > 6 THEN
      RAISE EXCEPTION 'No more than six teams may be confirmed';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER teams_confirmed_limit_trigger
AFTER INSERT OR UPDATE ON teams
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION enforce_confirmed_team_limit();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_final_assignment_shape()
RETURNS trigger AS $$
DECLARE
  assignment_count integer;
BEGIN
  SELECT count(*) INTO assignment_count
  FROM final_assignments
  WHERE final_allocation_id = NEW.final_allocation_id;

  IF assignment_count <> 6 THEN
    RAISE EXCEPTION 'A final allocation must contain exactly six assignments';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM final_assignments fa
    JOIN teams t ON t.id = fa.team_id
    WHERE fa.final_allocation_id = NEW.final_allocation_id
      AND (t.confirmed_for_allocation = false OR t.status <> 'accepted')
  ) THEN
    RAISE EXCEPTION 'Final assignments may only contain confirmed accepted teams';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER final_assignment_shape_trigger
AFTER INSERT OR UPDATE ON final_assignments
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION enforce_final_assignment_shape();
