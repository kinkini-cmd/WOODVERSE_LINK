-- Deletes every user, order and product, then the other seed files add demo data.
-- The demo accounts, including an admin, have a password that is published in this
-- repository, so this must never run against a real database. Two checks guard that:
--   1. You have to ask for it: psql -v allow_dev_seed=1 ...
--   2. It stops if any account is not a demo (@woodverse.example) address.
\set ON_ERROR_STOP on
\if :{?allow_dev_seed}
\else
  \warn 'Refusing to seed. This deletes all data. For a development database, add: -v allow_dev_seed=1'
  DO $$ BEGIN RAISE EXCEPTION 'seed not confirmed'; END $$;
\endif

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE email NOT LIKE '%@woodverse.example') THEN
    RAISE EXCEPTION 'Refusing to seed: this database has accounts that are not demo accounts.';
  END IF;
END $$;

TRUNCATE TABLE customization_requests, product_customizations, paint_options, fabric_options, messages, quotations, orders, products, vendors, users RESTART IDENTITY CASCADE;
