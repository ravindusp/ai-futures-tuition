CREATE TABLE "ai_calls" (
	"id" serial PRIMARY KEY NOT NULL,
	"route" text NOT NULL,
	"model" text NOT NULL,
	"latency_ms" integer NOT NULL,
	"first_token_ms" integer NOT NULL,
	"input_tokens" integer NOT NULL,
	"cached_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"reasoning_tokens" integer NOT NULL,
	"steps" integer NOT NULL,
	"cost_usd" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
