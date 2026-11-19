import knex from "knex";
import { describe, expect, it, vi } from "vitest";
import buildRefreshTokenService from "../src/common/refreshTokens";

describe("refresh token service", () => {
  let db;

  beforeEach(async () => {
    db = knex({
      client: "better-sqlite3",
      connection: { filename: ":memory:" },
      useNullAsDefault: true
    });

    await db.schema.createTable("refresh_tokens", (table) => {
      table.increments("id").primary();
      table.integer("user_id").notNullable();
      table.string("token_hash", 64).notNullable().unique();
      table.text("device_info");
      table.timestamp("expires_at").notNullable();
      table.timestamp("created_at");
      table.timestamp("last_used_at");
      table.boolean("revoked").defaultTo(false);
      table.timestamp("revoked_at");
      table.string("revoked_reason", 100);
      table.integer("replaced_by_token_id").nullable();
      table.string("tenant_id", 36);
      table.integer("organization_id");
    });
  });

  afterEach(async () => {
    await db.destroy();
  });

  it("revokes every user session when a revoked refresh token is reused", async () => {
    const refreshTokens = buildRefreshTokenService({ db });
    const user = { id: 10, tenantId: "tenant-a", organizationId: 1 };
    const firstToken = await refreshTokens.create(user);
    const secondToken = await refreshTokens.create(user);

    await refreshTokens.revoke(firstToken, "rotated");

    await expect(refreshTokens.verify(firstToken)).resolves.toBeNull();
    await expect(refreshTokens.verify(secondToken)).resolves.toBeNull();

    const rows = await db("refresh_tokens").where({ user_id: user.id }).orderBy("id", "asc");
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => Boolean(row.revoked))).toBe(true);
    expect(rows.every((row) => row.revoked_reason === "refresh_reuse_detected")).toBe(true);
  });

  it("propagates tenant and organization context when creating a refresh token for PostgreSQL", async () => {
    const raw = vi.fn().mockResolvedValue(undefined);
    const insert = vi.fn().mockResolvedValue(undefined);
    const executor = vi.fn((tableName) => {
      if (tableName === "refresh_tokens") {
        return { insert };
      }

      return undefined;
    });
    executor.client = { config: { client: "pg" } };
    executor.raw = raw;

    const refreshTokens = buildRefreshTokenService({ db: executor });

    await refreshTokens.create({ id: 10, tenantId: "tenant-a", organizationId: 7 });

    expect(raw).toHaveBeenCalled();
    expect(raw).toHaveBeenNthCalledWith(
      1,
      "SELECT set_config('app.tenant_id', ?, true), set_config('app.organization_id', ?, true), set_config('app.refresh_token_hash', ?, true), set_config('app.is_platform_admin', ?, true)",
      ["tenant-a", 7, expect.any(String), ""]
    );
    expect(insert).toHaveBeenCalledTimes(1);
  });
});
