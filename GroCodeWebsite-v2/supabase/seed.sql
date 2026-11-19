-- Seed dev (skills comunes). No crea usuarios: regístralos en la app y promueve el primero a ADMIN con SQL.
insert into public.skills (name) values
  ('TypeScript'), ('JavaScript'), ('React'), ('Next.js'), ('Node.js'), ('Express'),
  ('Python'), ('Django'), ('FastAPI'), ('Go'), ('Rust'), ('Java'), ('Spring Boot'),
  ('C#'), ('.NET'), ('PostgreSQL'), ('MySQL'), ('Supabase'), ('Docker'), ('Kubernetes'),
  ('AWS'), ('GCP'), ('Azure'), ('Tailwind CSS'), ('GraphQL'), ('REST API'),
  ('Prisma'), ('SQL'), ('Git'), ('Testing'), ('DevOps'), ('Linux'), ('Security')
on conflict (name) do nothing;

-- Crear el primer ADMIN (una vez que ese usuario ya exista en auth.users):
-- update public.profiles set role = 'ADMIN' where id = '<uuid-del-usuario>';
