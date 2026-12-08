import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

const userA = "10000000-0000-4000-8000-000000000001";
const userB = "10000000-0000-4000-8000-000000000002";

describe("RLS de favoritos em Postgres descartável", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE ROLE service_role;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      GRANT USAGE ON SCHEMA auth TO anon, authenticated;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
      INSERT INTO auth.users(id) VALUES ('${userA}'), ('${userB}');
    `);
    await db.exec(await readFile("db/schema.sql", "utf8"));
    await db.exec(await readFile("db/seed-reference.sql", "utf8"));
    await db.exec(await readFile("db/user-accounts.sql", "utf8"));
    await db.exec(`
      INSERT INTO public.products (
        id, slug, name, image_url, store_id, category_id,
        original_price, current_price, destination_url, source_url,
        status, published_at, verified_at, expires_at
      ) VALUES
        ('qa-favorite-a', 'qa-favorite-a', 'Fixture A', 'https://example.invalid/a.png',
          'str_amazon', 'eletronicos', 10, 5, 'https://example.invalid/a', 'https://example.invalid/a',
          'published', now(), now(), now() + interval '1 day'),
        ('qa-favorite-b', 'qa-favorite-b', 'Fixture B', 'https://example.invalid/b.png',
          'str_amazon', 'eletronicos', 10, 5, 'https://example.invalid/b', 'https://example.invalid/b',
          'published', now(), now(), now() + interval '1 day'),
        ('qa-favorite-draft', 'qa-favorite-draft', 'Draft fixture', 'https://example.invalid/draft.png',
          'str_amazon', 'eletronicos', 10, 5, 'https://example.invalid/draft', 'https://example.invalid/draft',
          'draft', NULL, NULL, now() + interval '1 day');
    `);
  }, 30_000);

  afterAll(async () => {
    await db?.close();
  });

  it("isola leitura, inserção e remoção pelo titular e mantém o upsert idempotente", async () => {
    await db.exec("SET ROLE authenticated");
    await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [userA]);
    await db.query("INSERT INTO public.user_favorites(user_id, product_id) VALUES ($1, $2)", [
      userA,
      "qa-favorite-a",
    ]);
    await db.query(
      "INSERT INTO public.user_favorites(user_id, product_id) VALUES ($1, $2) ON CONFLICT (user_id, product_id) DO NOTHING",
      [userA, "qa-favorite-a"],
    );
    expect(
      (await db.query<{ product_id: string }>("SELECT product_id FROM public.user_favorites")).rows,
    ).toEqual([{ product_id: "qa-favorite-a" }]);

    await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [userB]);
    await db.query("INSERT INTO public.user_favorites(user_id, product_id) VALUES ($1, $2)", [
      userB,
      "qa-favorite-b",
    ]);
    expect(
      (await db.query<{ product_id: string }>("SELECT product_id FROM public.user_favorites")).rows,
    ).toEqual([{ product_id: "qa-favorite-b" }]);

    await db.query("DELETE FROM public.user_favorites WHERE user_id = $1 AND product_id = $2", [
      userA,
      "qa-favorite-a",
    ]);
    await expect(
      db.query("INSERT INTO public.user_favorites(user_id, product_id) VALUES ($1, $2)", [
        userA,
        "qa-favorite-b",
      ]),
    ).rejects.toThrow();
    await expect(
      db.query("INSERT INTO public.user_favorites(user_id, product_id) VALUES ($1, $2)", [
        userB,
        "qa-favorite-draft",
      ]),
    ).rejects.toThrow();

    await db.exec("RESET ROLE");
    expect(
      (
        await db.query<{ user_id: string; product_id: string }>(
          "SELECT user_id, product_id FROM public.user_favorites ORDER BY user_id",
        )
      ).rows,
    ).toEqual([
      { user_id: userA, product_id: "qa-favorite-a" },
      { user_id: userB, product_id: "qa-favorite-b" },
    ]);
  }, 30_000);

  it("nega acesso anônimo à tabela privada", async () => {
    await db.exec("SET ROLE anon");
    await expect(db.query("SELECT product_id FROM public.user_favorites")).rejects.toThrow();
    await db.exec("RESET ROLE");
  });
});
