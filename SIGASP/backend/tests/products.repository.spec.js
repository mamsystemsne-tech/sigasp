import { describe, expect, it, vi } from "vitest";

import buildProductsRepository from "../src/modules/products/repository";

describe("products repository create", () => {
  function buildExecutor(insertResult, client = "pg") {
    const productsInsert = vi.fn().mockImplementation(() => {
      if (client === "pg") {
        return {
          returning: vi.fn().mockResolvedValue(insertResult)
        };
      }

      return insertResult;
    });

    const executor = vi.fn((tableName) => {
      if (tableName === "products") {
        return {
          insert: productsInsert
        };
      }

      return {
        where: vi.fn().mockReturnThis(),
        del: vi.fn().mockResolvedValue(undefined),
        insert: vi.fn().mockResolvedValue(undefined)
      };
    });

    executor.client = {
      config: {
        client
      }
    };

    return { executor, productsInsert };
  }

  it("uses the PostgreSQL insert return shape to recover the inserted id", async () => {
    const repo = buildProductsRepository({});
    const createdProduct = { id: 42, sku: "PRD-TEST-235", name: "Produit E2E test" };
    repo.findById = vi.fn().mockResolvedValue(createdProduct);

    const { executor, productsInsert } = buildExecutor({ rows: [{ id: 42 }] }, "pg");

    const result = await repo.create(
      {
        sku: "PRD-TEST-235",
        name: "Produit E2E test",
        description: "Produit de test e2e",
        unit: "piece",
        unitPrice: 1500,
        reorderLevel: 1,
        organizationId: 6,
        serviceCapabilities: [],
        channels: []
      },
      executor
    );

    expect(productsInsert).toHaveBeenCalledTimes(1);
    expect(productsInsert.mock.calls[0][0]).toMatchObject({
      sku: "PRD-TEST-235",
      name: "Produit E2E test"
    });
    expect(repo.findById).toHaveBeenCalledWith(42, 6, executor);
    expect(result).toEqual(createdProduct);
  });

  it("supports the SQLite insert return shape", async () => {
    const repo = buildProductsRepository({});
    const createdProduct = { id: 7, sku: "PRD-TEST-236", name: "Produit E2E test 2" };
    repo.findById = vi.fn().mockResolvedValue(createdProduct);

    const { executor, productsInsert } = buildExecutor([7], "sqlite3");

    const result = await repo.create(
      {
        sku: "PRD-TEST-236",
        name: "Produit E2E test 2",
        description: "Produit de test e2e",
        unit: "piece",
        unitPrice: 1500,
        reorderLevel: 1,
        organizationId: 6,
        serviceCapabilities: [],
        channels: []
      },
      executor
    );

    expect(productsInsert).toHaveBeenCalledTimes(1);
    expect(repo.findById).toHaveBeenCalledWith(7, 6, executor);
    expect(result).toEqual(createdProduct);
  });
});
