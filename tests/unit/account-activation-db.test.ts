import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("limita o cadastro e registra uma única ativação pelo serviço", async () => {
  const db = new PGlite();
  const id = "10000000-0000-4000-8000-000000000001";
  try {
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE ROLE service_role;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_app_meta_data jsonb, raw_user_meta_data jsonb);
      INSERT INTO auth.users VALUES ('${id}', 'test@example.invalid', '{"activation_required":true}', '{}');
    `);
    await db.exec(await readFile("db/consumer-account-activation.sql", "utf8"));
    const reserve = "SELECT public.reserve_consumer_signup('test-bucket') AS allowed";
    const activate = "SELECT public.complete_consumer_activation($1, $2, $3) AS activated";
    const args = [id, "test@example.invalid", "11912345678"];

    await db.exec("SET ROLE authenticated");
    await expect(db.query(reserve)).rejects.toThrow(/permission denied/);
    await expect(db.query(activate, args)).rejects.toThrow(/permission denied/);
    await db.exec("SET ROLE service_role");
    for (let attempt = 0; attempt < 6; attempt++) {
      expect((await db.query(reserve)).rows).toEqual([{ allowed: attempt < 5 }]);
    }
    expect((await db.query(activate, [id, "other@example.invalid", args[2]])).rows).toEqual([
      { activated: null },
    ]);
    expect((await db.query(activate, [id, args[1], "123"])).rows).toEqual([{ activated: null }]);
    expect((await db.query(activate, args)).rows).toEqual([{ activated: expect.any(String) }]);
    expect((await db.query(activate, [id, args[1], "11912345679"])).rows).toEqual([
      { activated: null },
    ]);
    await db.exec("RESET ROLE");
    expect(
      (
        await db.query(
          "SELECT raw_user_meta_data->>'activation_whatsapp' AS whatsapp FROM auth.users",
        )
      ).rows,
    ).toEqual([{ whatsapp: args[2] }]);
  } finally {
    await db.close();
  }
}, 30_000);
