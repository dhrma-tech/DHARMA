-- Seeds the editable Now section (schema `portfolio` in ONE's Supabase project; the
-- schema itself is ONE's migration 0006_portfolio.sql). Run once in ONE's SQL editor or
-- `psql "$PORTFOLIO_DATABASE_URL" -f supabase/seed.sql`. Edit rows afterwards, then
-- POST /api/revalidate {"tags": ["now"]}.

insert into portfolio.site_settings (key, value) values
  ('now_building', 'STEVE'),
  ('open_to_work', 'Open to internships')
on conflict (key) do nothing;

insert into portfolio.now_items (text, position)
select * from (values
  ('Building STEVE — eight always-on AI departments that run the work of a startup while the founder approves.', 1),
  ('Shipping DStack, a CLI that turns a rough idea into a structured AI-assisted build pipeline.', 2),
  ('Leading the powertrain team for Team Gladiator''s ATVC build.', 3)
) as v(text, position)
where not exists (select 1 from portfolio.now_items);
