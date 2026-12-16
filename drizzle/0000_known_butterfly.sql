CREATE TYPE "public"."allocation_run_status" AS ENUM('pending', 'running', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."student_category" AS ENUM('ensia', 'external');--> statement-breakpoint
CREATE TYPE "public"."team_status" AS ENUM('draft', 'submitted', 'accepted', 'waitlisted', 'rejected');--> statement-breakpoint
CREATE TABLE "allocation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "allocation_run_status" DEFAULT 'pending' NOT NULL,
	"solver_name" varchar(100),
	"solver_version" varchar(100),
	"objective_value" integer,
	"metadata" jsonb,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "clubs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(40) NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"available" boolean DEFAULT true NOT NULL,
	CONSTRAINT "clubs_slug_unique" UNIQUE("slug"),
	CONSTRAINT "clubs_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "final_allocations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recommendation_run_id" uuid,
	"approved_by_manager_id" uuid NOT NULL,
	"was_manually_modified" boolean DEFAULT false NOT NULL,
	"approved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "final_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"final_allocation_id" uuid NOT NULL,
	"team_id" uuid NOT NULL,
	"club_id" uuid NOT NULL,
	"manually_changed" boolean DEFAULT false NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "managers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "managers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"student_id" varchar(32) NOT NULL,
	"category" "student_category" NOT NULL,
	"ensia_email" varchar(255),
	"institution_name" varchar(150),
	"student_card_key" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "players_student_id_unique" UNIQUE("student_id"),
	CONSTRAINT "players_ensia_email_unique" UNIQUE("ensia_email"),
	CONSTRAINT "players_student_card_key_unique" UNIQUE("student_card_key"),
	CONSTRAINT "players_category_fields_check" CHECK ((
        ("players"."category" = 'ensia' AND "players"."ensia_email" IS NOT NULL AND "players"."institution_name" IS NULL AND "players"."student_card_key" IS NULL)
        OR
        ("players"."category" = 'external' AND "players"."ensia_email" IS NULL AND "players"."institution_name" IS NOT NULL AND "players"."student_card_key" IS NOT NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "recommended_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"allocation_run_id" uuid NOT NULL,
	"team_id" uuid NOT NULL,
	"club_id" uuid NOT NULL,
	"assigned_preference_rank" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_club_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"club_id" uuid NOT NULL,
	"preference_rank" integer NOT NULL,
	CONSTRAINT "team_club_preferences_rank_check" CHECK ("team_club_preferences"."preference_rank" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(40) NOT NULL,
	"leader_full_name" varchar(100) NOT NULL,
	"leader_phone" varchar(32) NOT NULL,
	"status" "team_status" DEFAULT 'draft' NOT NULL,
	"confirmed_for_allocation" boolean DEFAULT false NOT NULL,
	"confirmed_at" timestamp with time zone,
	"confirmed_by_manager_id" uuid,
	"declaration_accepted" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teams_name_unique" UNIQUE("name"),
	CONSTRAINT "teams_leader_phone_check" CHECK (char_length("teams"."leader_phone") between 7 and 32)
);
--> statement-breakpoint
ALTER TABLE "final_allocations" ADD CONSTRAINT "final_allocations_recommendation_run_id_allocation_runs_id_fk" FOREIGN KEY ("recommendation_run_id") REFERENCES "public"."allocation_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "final_allocations" ADD CONSTRAINT "final_allocations_approved_by_manager_id_managers_id_fk" FOREIGN KEY ("approved_by_manager_id") REFERENCES "public"."managers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "final_assignments" ADD CONSTRAINT "final_assignments_final_allocation_id_final_allocations_id_fk" FOREIGN KEY ("final_allocation_id") REFERENCES "public"."final_allocations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "final_assignments" ADD CONSTRAINT "final_assignments_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "final_assignments" ADD CONSTRAINT "final_assignments_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommended_assignments" ADD CONSTRAINT "recommended_assignments_allocation_run_id_allocation_runs_id_fk" FOREIGN KEY ("allocation_run_id") REFERENCES "public"."allocation_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommended_assignments" ADD CONSTRAINT "recommended_assignments_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommended_assignments" ADD CONSTRAINT "recommended_assignments_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_club_preferences" ADD CONSTRAINT "team_club_preferences_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_club_preferences" ADD CONSTRAINT "team_club_preferences_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_confirmed_by_manager_id_managers_id_fk" FOREIGN KEY ("confirmed_by_manager_id") REFERENCES "public"."managers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "final_assignments_allocation_team_idx" ON "final_assignments" USING btree ("final_allocation_id","team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "final_assignments_allocation_club_idx" ON "final_assignments" USING btree ("final_allocation_id","club_id");--> statement-breakpoint
CREATE UNIQUE INDEX "recommended_assignments_run_team_idx" ON "recommended_assignments" USING btree ("allocation_run_id","team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "recommended_assignments_run_club_idx" ON "recommended_assignments" USING btree ("allocation_run_id","club_id");--> statement-breakpoint
CREATE UNIQUE INDEX "team_club_preferences_team_club_idx" ON "team_club_preferences" USING btree ("team_id","club_id");--> statement-breakpoint
CREATE UNIQUE INDEX "team_club_preferences_team_rank_idx" ON "team_club_preferences" USING btree ("team_id","preference_rank");