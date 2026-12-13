create table if not exists meli_oauth_tokens (
  id integer primary key check (id = 1),
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table meli_oauth_tokens enable row level security;
revoke all on meli_oauth_tokens from anon, authenticated;
grant all on meli_oauth_tokens to service_role;
