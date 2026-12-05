


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."app_role" AS ENUM (
    'admin',
    'viewer'
);


ALTER TYPE "public"."app_role" OWNER TO "postgres";


CREATE TYPE "public"."inquiry_intent" AS ENUM (
    'buy',
    'sell',
    'invest',
    'viewing',
    'general'
);


ALTER TYPE "public"."inquiry_intent" OWNER TO "postgres";


CREATE TYPE "public"."inquiry_status" AS ENUM (
    'new',
    'contacted',
    'scheduled',
    'closed'
);


ALTER TYPE "public"."inquiry_status" OWNER TO "postgres";


CREATE TYPE "public"."listing_category" AS ENUM (
    'buy',
    'invest',
    'sold'
);


ALTER TYPE "public"."listing_category" OWNER TO "postgres";


CREATE TYPE "public"."listing_status" AS ENUM (
    'draft',
    'published',
    'archived'
);


ALTER TYPE "public"."listing_status" OWNER TO "postgres";


CREATE TYPE "public"."social_platform" AS ENUM (
    'tiktok',
    'instagram',
    'youtube'
);


ALTER TYPE "public"."social_platform" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'viewer'
  );
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;


ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."inquiries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "listing_id" "uuid",
    "source_social_post_id" "uuid",
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text",
    "intent" "public"."inquiry_intent" DEFAULT 'viewing'::"public"."inquiry_intent" NOT NULL,
    "preferred_date" "date",
    "message" "text" DEFAULT ''::"text" NOT NULL,
    "status" "public"."inquiry_status" DEFAULT 'new'::"public"."inquiry_status" NOT NULL,
    "admin_notes" "text",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "inquiries_full_name_check" CHECK (("char_length"(TRIM(BOTH FROM "full_name")) >= 2))
);


ALTER TABLE "public"."inquiries" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."listing_media" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "listing_id" "uuid" NOT NULL,
    "storage_path" "text" NOT NULL,
    "alt_text" "text" DEFAULT ''::"text" NOT NULL,
    "caption" "text",
    "width" integer,
    "height" integer,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_cover" boolean DEFAULT false NOT NULL,
    "linked_social_post_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."listing_media" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."listing_social_links" (
    "listing_id" "uuid" NOT NULL,
    "social_post_id" "uuid" NOT NULL,
    "is_primary_tour" boolean DEFAULT false NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."listing_social_links" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."listings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "title" "text" NOT NULL,
    "headline" "text",
    "category" "public"."listing_category" DEFAULT 'buy'::"public"."listing_category" NOT NULL,
    "property_type" "text" NOT NULL,
    "price" numeric(15,2),
    "currency" "text" DEFAULT 'KES'::"text" NOT NULL,
    "price_on_request" boolean DEFAULT false NOT NULL,
    "location_label" "text" NOT NULL,
    "neighborhood" "text",
    "city" "text" DEFAULT 'Nairobi'::"text" NOT NULL,
    "bedrooms" integer,
    "bathrooms" numeric(3,1),
    "area_sqm" numeric(10,2),
    "plot_size_label" "text",
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "highlights" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "specs" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "status" "public"."listing_status" DEFAULT 'draft'::"public"."listing_status" NOT NULL,
    "is_featured" boolean DEFAULT false NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "listings_area_sqm_check" CHECK (("area_sqm" >= (0)::numeric)),
    CONSTRAINT "listings_bathrooms_check" CHECK (("bathrooms" >= (0)::numeric)),
    CONSTRAINT "listings_bedrooms_check" CHECK (("bedrooms" >= 0))
);


ALTER TABLE "public"."listings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "full_name" "text",
    "role" "public"."app_role" DEFAULT 'viewer'::"public"."app_role" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."site_settings" (
    "singleton" boolean DEFAULT true NOT NULL,
    "brand_name" "text" DEFAULT 'Purity Homes'::"text" NOT NULL,
    "brand_tagline" "text" DEFAULT 'Luxury Living'::"text" NOT NULL,
    "contact_email" "text",
    "whatsapp_number" "text",
    "booking_url" "text",
    "social_links" "jsonb" DEFAULT '[{"url": "https://www.tiktok.com/@_purityhomes?lang=en", "active": true, "handle": "@_purityhomes", "platform": "tiktok"}]'::"jsonb" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "site_settings_singleton_check" CHECK (("singleton" = true))
);


ALTER TABLE "public"."site_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."social_posts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "platform" "public"."social_platform" DEFAULT 'tiktok'::"public"."social_platform" NOT NULL,
    "external_id" "text" NOT NULL,
    "source_url" "text" NOT NULL,
    "title" "text",
    "caption" "text",
    "cached_thumbnail_path" "text",
    "fallback_video_path" "text",
    "duration_seconds" integer,
    "is_published" boolean DEFAULT true NOT NULL,
    "is_featured" boolean DEFAULT false NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "posted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "social_posts_duration_seconds_check" CHECK (("duration_seconds" > 0))
);


ALTER TABLE "public"."social_posts" OWNER TO "postgres";


ALTER TABLE ONLY "public"."inquiries"
    ADD CONSTRAINT "inquiries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."listing_media"
    ADD CONSTRAINT "listing_media_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."listing_social_links"
    ADD CONSTRAINT "listing_social_links_pkey" PRIMARY KEY ("listing_id", "social_post_id");



ALTER TABLE ONLY "public"."listings"
    ADD CONSTRAINT "listings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."listings"
    ADD CONSTRAINT "listings_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."site_settings"
    ADD CONSTRAINT "site_settings_pkey" PRIMARY KEY ("singleton");



ALTER TABLE ONLY "public"."social_posts"
    ADD CONSTRAINT "social_posts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."social_posts"
    ADD CONSTRAINT "uq_social_platform_external" UNIQUE ("platform", "external_id");



CREATE INDEX "idx_inquiries_status_created" ON "public"."inquiries" USING "btree" ("status", "created_at" DESC);



CREATE INDEX "idx_listing_media_listing_sort" ON "public"."listing_media" USING "btree" ("listing_id", "sort_order");



CREATE INDEX "idx_listings_category" ON "public"."listings" USING "btree" ("category") WHERE ("status" = 'published'::"public"."listing_status");



CREATE INDEX "idx_listings_neighborhood" ON "public"."listings" USING "btree" ("neighborhood") WHERE ("status" = 'published'::"public"."listing_status");



CREATE INDEX "idx_listings_status_featured" ON "public"."listings" USING "btree" ("status", "is_featured" DESC, "created_at" DESC);



CREATE INDEX "idx_lsl_social_post" ON "public"."listing_social_links" USING "btree" ("social_post_id");



CREATE INDEX "idx_social_posts_published_order" ON "public"."social_posts" USING "btree" ("is_published", "is_featured" DESC, "display_order", "created_at" DESC);



CREATE UNIQUE INDEX "uq_listing_single_cover" ON "public"."listing_media" USING "btree" ("listing_id") WHERE ("is_cover" = true);



CREATE OR REPLACE TRIGGER "trg_inquiries_updated_at" BEFORE UPDATE ON "public"."inquiries" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_listing_media_updated_at" BEFORE UPDATE ON "public"."listing_media" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_listings_updated_at" BEFORE UPDATE ON "public"."listings" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_site_settings_updated_at" BEFORE UPDATE ON "public"."site_settings" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_social_posts_updated_at" BEFORE UPDATE ON "public"."social_posts" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



ALTER TABLE ONLY "public"."inquiries"
    ADD CONSTRAINT "inquiries_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."inquiries"
    ADD CONSTRAINT "inquiries_source_social_post_id_fkey" FOREIGN KEY ("source_social_post_id") REFERENCES "public"."social_posts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."listing_media"
    ADD CONSTRAINT "listing_media_linked_social_post_id_fkey" FOREIGN KEY ("linked_social_post_id") REFERENCES "public"."social_posts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."listing_media"
    ADD CONSTRAINT "listing_media_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."listing_social_links"
    ADD CONSTRAINT "listing_social_links_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."listing_social_links"
    ADD CONSTRAINT "listing_social_links_social_post_id_fkey" FOREIGN KEY ("social_post_id") REFERENCES "public"."social_posts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Admins manage inquiries" ON "public"."inquiries" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage listing media" ON "public"."listing_media" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage listing-social links" ON "public"."listing_social_links" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage listings" ON "public"."listings" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage profiles" ON "public"."profiles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage site settings" ON "public"."site_settings" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage social posts" ON "public"."social_posts" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Public can read site settings" ON "public"."site_settings" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public can submit inquiries" ON "public"."inquiries" FOR INSERT TO "authenticated", "anon" WITH CHECK ((("char_length"(TRIM(BOTH FROM "full_name")) >= 2) AND (POSITION(('@'::"text") IN ("email")) > 1)));



CREATE POLICY "Public can view media of published listings" ON "public"."listing_media" FOR SELECT TO "authenticated", "anon" USING (("public"."is_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."listings" "l"
  WHERE (("l"."id" = "listing_media"."listing_id") AND ("l"."status" = 'published'::"public"."listing_status"))))));



CREATE POLICY "Public can view published listing-social links" ON "public"."listing_social_links" FOR SELECT TO "authenticated", "anon" USING (("public"."is_admin"() OR ((EXISTS ( SELECT 1
   FROM "public"."listings" "l"
  WHERE (("l"."id" = "listing_social_links"."listing_id") AND ("l"."status" = 'published'::"public"."listing_status")))) AND (EXISTS ( SELECT 1
   FROM "public"."social_posts" "sp"
  WHERE (("sp"."id" = "listing_social_links"."social_post_id") AND ("sp"."is_published" = true)))))));



CREATE POLICY "Public can view published listings" ON "public"."listings" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'published'::"public"."listing_status") OR "public"."is_admin"()));



CREATE POLICY "Public can view published social posts" ON "public"."social_posts" FOR SELECT TO "authenticated", "anon" USING ((("is_published" = true) OR "public"."is_admin"()));



CREATE POLICY "Users can view own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = "auth"."uid"()) OR "public"."is_admin"()));



ALTER TABLE "public"."inquiries" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."listing_media" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."listing_social_links" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."listings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."site_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."social_posts" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































REVOKE ALL ON FUNCTION "public"."is_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "service_role";


















GRANT ALL ON TABLE "public"."inquiries" TO "service_role";
GRANT INSERT ON TABLE "public"."inquiries" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."inquiries" TO "authenticated";



GRANT ALL ON TABLE "public"."listing_media" TO "service_role";
GRANT SELECT ON TABLE "public"."listing_media" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."listing_media" TO "authenticated";



GRANT ALL ON TABLE "public"."listing_social_links" TO "service_role";
GRANT SELECT ON TABLE "public"."listing_social_links" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."listing_social_links" TO "authenticated";



GRANT ALL ON TABLE "public"."listings" TO "service_role";
GRANT SELECT ON TABLE "public"."listings" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."listings" TO "authenticated";



GRANT ALL ON TABLE "public"."profiles" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."profiles" TO "authenticated";



GRANT ALL ON TABLE "public"."site_settings" TO "service_role";
GRANT SELECT ON TABLE "public"."site_settings" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."site_settings" TO "authenticated";



GRANT ALL ON TABLE "public"."social_posts" TO "service_role";
GRANT SELECT ON TABLE "public"."social_posts" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."social_posts" TO "authenticated";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";































