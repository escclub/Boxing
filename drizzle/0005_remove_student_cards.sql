ALTER TABLE "players" DROP CONSTRAINT "players_ensia_email_unique";--> statement-breakpoint
ALTER TABLE "players" DROP CONSTRAINT "players_student_card_key_unique";--> statement-breakpoint
ALTER TABLE "players" DROP CONSTRAINT "players_category_fields_check";--> statement-breakpoint
ALTER TABLE "final_allocations" DROP CONSTRAINT "final_allocations_approved_by_manager_id_managers_id_fk";
--> statement-breakpoint
ALTER TABLE "teams" DROP CONSTRAINT "teams_confirmed_by_manager_id_managers_id_fk";
--> statement-breakpoint
ALTER TABLE "final_allocations" DROP COLUMN "approved_by_manager_id";--> statement-breakpoint
ALTER TABLE "players" DROP COLUMN "category";--> statement-breakpoint
ALTER TABLE "players" DROP COLUMN "ensia_email";--> statement-breakpoint
ALTER TABLE "players" DROP COLUMN "institution_name";--> statement-breakpoint
ALTER TABLE "players" DROP COLUMN "student_card_key";--> statement-breakpoint
ALTER TABLE "teams" DROP COLUMN "leader_full_name";--> statement-breakpoint
ALTER TABLE "teams" DROP COLUMN "confirmed_by_manager_id";--> statement-breakpoint
DROP TYPE "public"."student_category";--> statement-breakpoint
DROP TABLE "managers";
