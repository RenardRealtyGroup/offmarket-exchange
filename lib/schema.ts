export const SCHEMA_SQL = `
create table if not exists users (
  id serial primary key,
  email text not null unique,
  name text not null,
  phone text,
  password_hash text not null,
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'pending' check (status in ('pending','approved','declined','suspended')),
  member_type text,
  plan text,
  counties text,
  buying_power text,
  goal text,
  comped boolean not null default false,
  stripe_customer_id text,
  sub_status text,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create table if not exists listings (
  id serial primary key,
  owner_id integer references users(id) on delete set null,
  title text not null,
  type text not null,
  address text,
  city text not null,
  county text not null,
  lat double precision,
  lng double precision,
  price numeric not null,
  sqft integer,
  lot_acres numeric,
  units integer,
  beds integer,
  baths numeric,
  year_built integer,
  gross numeric,
  noi numeric,
  occupancy numeric,
  revenue numeric,
  sde numeric,
  arv numeric,
  rehab jsonb not null default '[]'::jsonb,
  seller_type text,
  motivation text,
  description text,
  photos jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending','active','rejected','sold','withdrawn')),
  featured boolean not null default false,
  want_rehab boolean not null default false,
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists listings_status_idx on listings(status);

create table if not exists inquiries (
  id serial primary key,
  listing_id integer references listings(id) on delete cascade,
  from_id integer references users(id) on delete cascade,
  kind text not null default 'lister',
  message text not null,
  pof boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists favorites (
  user_id integer not null references users(id) on delete cascade,
  listing_id integer not null references listings(id) on delete cascade,
  primary key (user_id, listing_id)
);

create table if not exists saved_searches (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  name text not null,
  filters jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists ad_requests (
  id serial primary key,
  company text not null,
  contact text not null,
  email text not null,
  phone text,
  slot text,
  industry text,
  notes text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists partners (
  id serial primary key,
  category text not null,
  name text not null,
  description text,
  url text,
  phone text,
  featured boolean not null default false,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists ads (
  id serial primary key,
  slot text not null check (slot in ('banner','sidebar')),
  advertiser text not null,
  headline text not null,
  body text,
  cta_label text,
  cta_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists password_resets (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  token_hash text not null unique,
  source text not null default 'member',
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table users add column if not exists reset_requested_at timestamptz;
`;
