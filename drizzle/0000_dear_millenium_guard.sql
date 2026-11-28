CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_one_id" text NOT NULL,
	"user_two_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_canonical_order_check" CHECK ("matches"."user_one_id" < "matches"."user_two_id")
);
--> statement-breakpoint
CREATE TABLE "swipes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"swiper_id" text NOT NULL,
	"target_id" text NOT NULL,
	"direction" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "swipes_direction_check" CHECK ("swipes"."direction" IN ('like', 'pass')),
	CONSTRAINT "swipes_no_self_swipe" CHECK ("swipes"."swiper_id" <> "swipes"."target_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"age" integer NOT NULL,
	"photo_url" text NOT NULL,
	"bio" text NOT NULL,
	"city" text NOT NULL,
	"college" text,
	"interests" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_age_adult_check" CHECK ("users"."age" >= 18)
);
--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_user_one_id_users_id_fk" FOREIGN KEY ("user_one_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_user_two_id_users_id_fk" FOREIGN KEY ("user_two_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "swipes" ADD CONSTRAINT "swipes_swiper_id_users_id_fk" FOREIGN KEY ("swiper_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "swipes" ADD CONSTRAINT "swipes_target_id_users_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "matches_users_unique" ON "matches" USING btree ("user_one_id","user_two_id");--> statement-breakpoint
CREATE INDEX "matches_user_one_idx" ON "matches" USING btree ("user_one_id");--> statement-breakpoint
CREATE INDEX "matches_user_two_idx" ON "matches" USING btree ("user_two_id");--> statement-breakpoint
CREATE INDEX "matches_created_at_idx" ON "matches" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "swipes_swiper_target_unique" ON "swipes" USING btree ("swiper_id","target_id");--> statement-breakpoint
CREATE INDEX "swipes_swiper_created_idx" ON "swipes" USING btree ("swiper_id","created_at");--> statement-breakpoint
CREATE INDEX "swipes_target_direction_idx" ON "swipes" USING btree ("target_id","direction");--> statement-breakpoint
CREATE INDEX "users_created_at_id_idx" ON "users" USING btree ("created_at","id");