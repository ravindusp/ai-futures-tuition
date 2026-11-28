CREATE TABLE "payments" (
	"student_id" integer NOT NULL,
	"class_id" integer NOT NULL,
	"month" text NOT NULL,
	"amount" integer NOT NULL,
	"paid_at" date,
	CONSTRAINT "payments_student_id_class_id_month_pk" PRIMARY KEY("student_id","class_id","month")
);
--> statement-breakpoint
CREATE TABLE "quiz_answers" (
	"session_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"question_index" integer NOT NULL,
	"choice" integer NOT NULL,
	"correct" boolean NOT NULL,
	"points" integer NOT NULL,
	CONSTRAINT "quiz_answers_session_id_player_id_question_index_pk" PRIMARY KEY("session_id","player_id","question_index")
);
--> statement-breakpoint
CREATE TABLE "quiz_players" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"name" text NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quiz_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"class_id" integer,
	"title" text NOT NULL,
	"topic" text NOT NULL,
	"questions" jsonb NOT NULL,
	"status" text DEFAULT 'lobby' NOT NULL,
	"current_index" integer DEFAULT 0 NOT NULL,
	"question_started_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_sessions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"scope" text NOT NULL,
	"title" text NOT NULL,
	"facts" jsonb NOT NULL,
	"blocks" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_answers" ADD CONSTRAINT "quiz_answers_session_id_quiz_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quiz_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_answers" ADD CONSTRAINT "quiz_answers_player_id_quiz_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."quiz_players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_players" ADD CONSTRAINT "quiz_players_session_id_quiz_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quiz_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_sessions" ADD CONSTRAINT "quiz_sessions_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE set null ON UPDATE no action;