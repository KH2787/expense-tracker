-- Expense Tracker / Phase 7 — read-only authentication schema audit.
-- Intended database: expense_tracker (PostgreSQL).
-- From the repository root:
--   psql -d expense_tracker -f server/sql/check_auth_schema.sql
-- Or, when connected via psql:
--   \i server/sql/check_auth_schema.sql
--
-- This script does NOT create, alter, or delete tables or records.
-- It inspects schema metadata only; it does not select account credentials
-- or return users, password hashes, or other private financial data.
-- Assumption: project tables are in the public schema.

-- 1) Confirm the connection and whether the local users table exists.
SELECT
    current_database() AS connected_database,
    to_regclass('public.users') AS users_table;

-- 2) Inspect actual user-account column types, defaults, and nullability.
-- Compare results to the design document's REFERENCE schema rather
-- than assuming the reference schema was applied locally.
SELECT
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'users'
ORDER BY ordinal_position;

-- 3) Check primary keys, uniqueness, and other table constraints.
SELECT
    con.conname AS constraint_name,
    CASE con.contype
        WHEN 'p' THEN 'PRIMARY KEY'
        WHEN 'u' THEN 'UNIQUE'
        WHEN 'f' THEN 'FOREIGN KEY'
        WHEN 'c' THEN 'CHECK'
        ELSE con.contype::text
    END AS constraint_type,
    pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint AS con
JOIN pg_class AS tab
  ON tab.oid = con.conrelid
JOIN pg_namespace AS ns
  ON ns.oid = tab.relnamespace
WHERE ns.nspname = 'public'
  AND tab.relname = 'users'
ORDER BY con.conname;

-- 4) Inspect user-table indexes (including unique indexes).
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'users'
ORDER BY indexname;

-- 5) Check whether financial tables have user_id columns.
-- This verifies column presence ONLY, not row ownership, foreign keys,
-- authorization rules, or correct server-side access enforcement.
WITH financial_tables (table_name) AS (
    VALUES
        ('expenses'),
        ('income'),
        ('recurring_expenses'),
        ('budgets')
)
SELECT
    tables.table_name,
    to_regclass(format('public.%I', tables.table_name)) IS NOT NULL
        AS table_exists,
    EXISTS (
        SELECT 1
        FROM information_schema.columns AS cols
        WHERE cols.table_schema = 'public'
          AND cols.table_name = tables.table_name
          AND cols.column_name = 'user_id'
    ) AS user_id_column_exists
FROM financial_tables AS tables
ORDER BY tables.table_name;
