# Database

The canonical schema is managed via migrations in `backend/api/src/migrations/`.

Run:

```bash
npm run migrate --workspace=backend/api
```

## First admin account

Admins cannot register on the website. Create the first one from `woodverse/`:

```bash
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run create-admin --workspace=backend/api
```

It asks for a password and never changes an existing account.

## Development seed data

**Seeding deletes all existing data.** It only runs with `-v allow_dev_seed=1`, and stops if the database has any account outside `@woodverse.example`. Every demo account uses the password `password123`; sign in as `admin@woodverse.example`, `customer@woodverse.example` or `vendor01@woodverse.example`. Never seed a public database.

Seed data is split into use-case files in `database/seeds/`:

- `00_reset.sql` - clears seeded tables
- `01_users.sql` - one admin, one customer and the vendor accounts
- `02_vendors.sql` - vendor profiles
- `03_products.sql` - catalog products
- `04_fabric_options.sql` - fabric customization choices
- `05_paint_options.sql` - paint customization choices
- `06_product_customizations.sql` - product-specific customization mappings
- `07_customization_requests.sql` - sample customer requests
- `08_orders.sql` - order lifecycle examples
- `09_quotations.sql` - quotation examples
- `10_messages.sql` - chat/message examples

Run the complete seed from the repository root:

```bash
psql "$DATABASE_URL" -v allow_dev_seed=1 -f woodverse/database/seed.sql
```

Individual files can be run independently when their prerequisite seed data exists. Run `00_reset.sql` first, then the files in numeric order:

```bash
psql "$DATABASE_URL" -v allow_dev_seed=1 -f woodverse/database/seeds/00_reset.sql
psql "$DATABASE_URL" -v allow_dev_seed=1 -f woodverse/database/seeds/01_users.sql
psql "$DATABASE_URL" -v allow_dev_seed=1 -f woodverse/database/seeds/02_vendors.sql
```