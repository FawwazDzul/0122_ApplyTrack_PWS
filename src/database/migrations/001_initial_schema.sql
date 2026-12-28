-- ApplyTrack PWS 2026 — PostgreSQL Schema Migration (13 Tables, Sequelize-Compatible)
-- Deployed to Supabase project: applytrack-pws

DO $$ BEGIN CREATE TYPE "enum_users_role" AS ENUM ('STUDENT', 'RECRUITER'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_student_skills_proficiency_level" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_vacancies_work_mode" AS ENUM ('ONSITE', 'HYBRID', 'REMOTE'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_vacancies_status" AS ENUM ('DRAFT', 'OPEN', 'CLOSED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_documents_document_type" AS ENUM ('CV', 'PORTFOLIO'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_applications_status" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'INTERVIEW', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_interviews_status" AS ENUM ('SCHEDULED', 'CANCELLED', 'COMPLETED'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE "enum_chat_messages_role" AS ENUM ('user', 'assistant'); EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS "users" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(150) NOT NULL UNIQUE,
  "password_hash" VARCHAR(255) NOT NULL,
  "role" "enum_users_role" NOT NULL DEFAULT 'STUDENT',
  "phone" VARCHAR(20),
  "bio" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "companies" (
  "id" SERIAL PRIMARY KEY,
  "recruiter_id" INTEGER NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "name" VARCHAR(150) NOT NULL,
  "industry" VARCHAR(100) NOT NULL,
  "description" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "website" VARCHAR(255),
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "skills" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL UNIQUE,
  "category" VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS "student_skills" (
  "student_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "skill_id" INTEGER NOT NULL REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "proficiency_level" "enum_student_skills_proficiency_level" NOT NULL,
  PRIMARY KEY ("student_id", "skill_id")
);

CREATE TABLE IF NOT EXISTS "refresh_tokens" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "jti" VARCHAR(64) NOT NULL UNIQUE,
  "token_hash" VARCHAR(128) NOT NULL UNIQUE,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "revoked_at" TIMESTAMPTZ,
  "replaced_by_jti" VARCHAR(64),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "refresh_tokens_user_id_idx" ON "refresh_tokens" ("user_id");
CREATE INDEX IF NOT EXISTS "refresh_tokens_expires_at_idx" ON "refresh_tokens" ("expires_at");

CREATE TABLE IF NOT EXISTS "vacancies" (
  "id" SERIAL PRIMARY KEY,
  "company_id" INTEGER NOT NULL REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "title" VARCHAR(150) NOT NULL,
  "description" TEXT NOT NULL,
  "requirements" TEXT NOT NULL,
  "location" VARCHAR(150) NOT NULL,
  "work_mode" "enum_vacancies_work_mode" NOT NULL,
  "deadline" TIMESTAMPTZ NOT NULL,
  "status" "enum_vacancies_status" NOT NULL DEFAULT 'DRAFT',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "vacancies_company_id_idx" ON "vacancies" ("company_id");
CREATE INDEX IF NOT EXISTS "vacancies_title_idx" ON "vacancies" ("title");
CREATE INDEX IF NOT EXISTS "vacancies_location_idx" ON "vacancies" ("location");
CREATE INDEX IF NOT EXISTS "vacancies_status_idx" ON "vacancies" ("status");

CREATE TABLE IF NOT EXISTS "vacancy_skills" (
  "vacancy_id" INTEGER NOT NULL REFERENCES "vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "skill_id" INTEGER NOT NULL REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("vacancy_id", "skill_id")
);

CREATE TABLE IF NOT EXISTS "documents" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "document_type" "enum_documents_document_type" NOT NULL,
  "original_file_name" VARCHAR(255) NOT NULL,
  "mime_type" VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  "size_bytes" INTEGER NOT NULL,
  "server_storage_path" VARCHAR(255) NOT NULL,
  "is_archived" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "documents_user_type_archived_idx" ON "documents" ("user_id", "document_type", "is_archived");

CREATE TABLE IF NOT EXISTS "applications" (
  "id" SERIAL PRIMARY KEY,
  "student_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "vacancy_id" INTEGER NOT NULL REFERENCES "vacancies"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "cv_document_id" INTEGER REFERENCES "documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "portfolio_document_id" INTEGER REFERENCES "documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "status" "enum_applications_status" NOT NULL DEFAULT 'DRAFT',
  "submitted_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("student_id", "vacancy_id")
);
CREATE INDEX IF NOT EXISTS "applications_student_status_idx" ON "applications" ("student_id", "status");
CREATE INDEX IF NOT EXISTS "applications_vacancy_status_idx" ON "applications" ("vacancy_id", "status");

CREATE TABLE IF NOT EXISTS "interviews" (
  "id" SERIAL PRIMARY KEY,
  "application_id" INTEGER NOT NULL UNIQUE REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "interview_at" TIMESTAMPTZ NOT NULL,
  "location_or_link" VARCHAR(255) NOT NULL,
  "notes" TEXT,
  "status" "enum_interviews_status" NOT NULL DEFAULT 'SCHEDULED',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "interviews_at_status_idx" ON "interviews" ("interview_at", "status");

CREATE TABLE IF NOT EXISTS "application_reviews" (
  "id" SERIAL PRIMARY KEY,
  "application_id" INTEGER NOT NULL UNIQUE REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "recruiter_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "cv_rating" INTEGER NOT NULL CHECK ("cv_rating" BETWEEN 1 AND 5),
  "skill_rating" INTEGER NOT NULL CHECK ("skill_rating" BETWEEN 1 AND 5),
  "portfolio_rating" INTEGER CHECK ("portfolio_rating" BETWEEN 1 AND 5),
  "comment" TEXT NOT NULL,
  "reviewed_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "application_status_histories" (
  "id" SERIAL PRIMARY KEY,
  "application_id" INTEGER NOT NULL REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "from_status" VARCHAR(30),
  "to_status" VARCHAR(30) NOT NULL,
  "changed_by" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "note" TEXT,
  "changed_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "app_histories_app_changed_idx" ON "application_status_histories" ("application_id", "changed_at");

CREATE TABLE IF NOT EXISTS "chat_messages" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "role" "enum_chat_messages_role" NOT NULL,
  "content" TEXT NOT NULL,
  "provider" VARCHAR(30) NOT NULL DEFAULT 'fallback',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "chat_messages_user_created_idx" ON "chat_messages" ("user_id", "created_at");
