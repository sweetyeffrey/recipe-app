-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- RECIPES
-- ============================================================
create table if not exists public.recipes (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null,
  description text,
  category    text,
  subcategory text,
  tags        text[] not null default '{}',
  servings    integer,
  youtube_url text,
  source_url  text,
  image_url   text,
  created_at  timestamptz not null default now()
);

create index on public.recipes(user_id);

alter table public.recipes enable row level security;

create policy "Users can manage their own recipes"
  on public.recipes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- INGREDIENTS
-- ============================================================
create table if not exists public.ingredients (
  id            uuid primary key default uuid_generate_v4(),
  recipe_id     uuid not null references public.recipes(id) on delete cascade,
  name          text not null,
  quantity      text,
  unit          text,
  store_section text
);

create index on public.ingredients(recipe_id);

alter table public.ingredients enable row level security;

create policy "Users can manage ingredients of their recipes"
  on public.ingredients for all
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

-- ============================================================
-- STEPS
-- ============================================================
create table if not exists public.steps (
  id          uuid primary key default uuid_generate_v4(),
  recipe_id   uuid not null references public.recipes(id) on delete cascade,
  step_number integer not null,
  instruction text not null
);

create index on public.steps(recipe_id);

alter table public.steps enable row level security;

create policy "Users can manage steps of their recipes"
  on public.steps for all
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = steps.recipe_id
        and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = steps.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

-- ============================================================
-- NOTES
-- ============================================================
create table if not exists public.notes (
  id        uuid primary key default uuid_generate_v4(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  content   text not null
);

create index on public.notes(recipe_id);

alter table public.notes enable row level security;

create policy "Users can manage notes of their recipes"
  on public.notes for all
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = notes.recipe_id
        and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = notes.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

-- ============================================================
-- SHOPPING LISTS
-- ============================================================
create table if not exists public.shopping_lists (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

create index on public.shopping_lists(user_id);

alter table public.shopping_lists enable row level security;

create policy "Users can manage their own shopping lists"
  on public.shopping_lists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- SHOPPING LIST ITEMS
-- ============================================================
create table if not exists public.shopping_list_items (
  id              uuid primary key default uuid_generate_v4(),
  list_id         uuid not null references public.shopping_lists(id) on delete cascade,
  ingredient_name text not null,
  quantity        text,
  unit            text,
  store_section   text,
  is_checked      boolean not null default false,
  recipe_id       uuid references public.recipes(id) on delete set null
);

create index on public.shopping_list_items(list_id);

alter table public.shopping_list_items enable row level security;

create policy "Users can manage items in their shopping lists"
  on public.shopping_list_items for all
  using (
    exists (
      select 1 from public.shopping_lists
      where shopping_lists.id = shopping_list_items.list_id
        and shopping_lists.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.shopping_lists
      where shopping_lists.id = shopping_list_items.list_id
        and shopping_lists.user_id = auth.uid()
    )
  );
