/**
 * Repository layer for products.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function stockQuery(executor, organizationId) {
  const bindings = ["IN"];
  let sql = "select product_id, SUM(CASE WHEN operation = ? THEN quantity ELSE -quantity END) as current_stock from stock_entries";

  if (organizationId !== undefined && organizationId !== null) {
    sql += " where organization_id = ?";
    bindings.push(organizationId);
  }

  sql += " group by product_id";
  return executor.raw(`(${sql}) as stock_totals`, bindings);
}

function buildProductsRepository(db) {
  function tenantColumns(payload) {
    return payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

  function organizationColumns(payload) {
    return payload.organizationId ? { organization_id: payload.organizationId } : {};
  }

  function auditColumns(payload) {
    return {
      ...(payload.createdBy !== undefined ? { created_by: payload.createdBy } : {}),
      ...(payload.updatedBy !== undefined ? { updated_by: payload.updatedBy } : {})
    };
  }

  function productFields(payload) {
    return {
      ...(payload.sku !== undefined ? { sku: payload.sku } : {}),
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.description !== undefined ? { description: payload.description } : {}),
      ...(payload.unit !== undefined ? { unit: payload.unit } : {}),
      ...(payload.unitPrice !== undefined ? { unit_price: payload.unitPrice } : {}),
      ...(payload.reorderLevel !== undefined ? { reorder_level: payload.reorderLevel } : {}),
      ...(payload.productCode !== undefined ? { product_code: payload.productCode } : {}),
      ...(payload.categoryCode !== undefined ? { category_code: payload.categoryCode } : {}),
      ...(payload.productTypeCode !== undefined ? { product_type_code: payload.productTypeCode } : {}),
      ...(payload.longDescription !== undefined ? { long_description: payload.longDescription } : {}),
      ...(payload.shortDescription !== undefined ? { short_description: payload.shortDescription } : {}),
      ...(payload.unitOfMeasure !== undefined ? { unit_of_measure: payload.unitOfMeasure } : {}),
      ...(payload.whoFamily !== undefined ? { who_family: payload.whoFamily } : {}),
      ...(payload.clic !== undefined ? { clic: payload.clic } : {}),
      ...(payload.manufacturerId !== undefined ? { manufacturer_id: payload.manufacturerId } : {}),
      ...(payload.qualityCategory !== undefined ? { quality_category: payload.qualityCategory } : {}),
      ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}),
      ...(payload.dosage !== undefined ? { dosage: payload.dosage } : {}),
      ...(payload.pharmaceuticalForm !== undefined ? { pharmaceutical_form: payload.pharmaceuticalForm } : {}),
      ...(payload.barcode !== undefined ? { barcode: payload.barcode } : {}),
      ...(payload.gtin !== undefined ? { gtin: payload.gtin } : {}),
      ...(payload.batchTracking !== undefined ? { batch_tracking: payload.batchTracking } : {}),
      ...(payload.expiryTracking !== undefined ? { expiry_tracking: payload.expiryTracking } : {}),
      ...(payload.coldChainRequired !== undefined ? { cold_chain_required: payload.coldChainRequired } : {}),
      ...(payload.narcoticControlled !== undefined ? { narcotic_controlled: payload.narcoticControlled } : {}),
      ...(payload.minStockLevel !== undefined ? { min_stock_level: payload.minStockLevel } : {}),
      ...(payload.maxStockLevel !== undefined ? { max_stock_level: payload.maxStockLevel } : {})
    };
  }

  function normalizeDbProduct(p) {
    if (!p) return p;
    const out = { ...p };

    // metadata may be JSON string in SQLite
    if (out.metadata && typeof out.metadata === 'string') {
      try {
        out.metadata = JSON.parse(out.metadata);
      } catch (e) {
        out.metadata = {};
      }
    }

    // Normalize boolean-ish numeric fields
    const bools = ['batchTracking', 'expiryTracking', 'coldChainRequired', 'narcoticControlled'];
    for (const f of bools) {
      if (out[f] === 1 || out[f] === '1' || out[f] === true) out[f] = true;
      else out[f] = false;
    }

    // current_stock may be returned as string/number, coerce to number
    if (out.current_stock !== undefined && out.current_stock !== null) {
      out.current_stock = Number(out.current_stock) || 0;
    }

    return out;
  }

  function buildBaseProductQuery(executor, organizationId) {
    return executor('products')
      .leftJoin(stockQuery(executor, organizationId), 'products.id', 'stock_totals.product_id')
      .leftJoin('manufacturers', function () {
        this.on('products.manufacturer_id', 'manufacturers.id')
          .andOn('products.organization_id', 'manufacturers.organization_id');
      })
      .select(
        'products.id',
        'products.sku',
        'products.product_code as productCode',
        'products.name',
        'products.description',
        'products.long_description as longDescription',
        'products.short_description as shortDescription',
        'products.unit',
        'products.unit_price as unitPrice',
        'products.reorder_level as reorderLevel',
        'products.category_code as categoryCode',
        'products.product_type_code as productTypeCode',
        'products.unit_of_measure as unitOfMeasure',
        'products.who_family as whoFamily',
        'products.clic',
        'products.quality_category as qualityCategory',
        'products.manufacturer_id as manufacturerId',
        'products.metadata',
        'products.dosage',
        'products.pharmaceutical_form as pharmaceuticalForm',
        'products.barcode',
        'products.gtin',
        'products.batch_tracking as batchTracking',
        'products.expiry_tracking as expiryTracking',
        'products.cold_chain_required as coldChainRequired',
        'products.narcotic_controlled as narcoticControlled',
        'products.min_stock_level as minStockLevel',
        'products.max_stock_level as maxStockLevel',
        'manufacturers.name as manufacturerName',
        'manufacturers.country as manufacturerCountry',
        'manufacturers.who_prequalified as manufacturerWhoPrequalified',
        'manufacturers.certification as manufacturerCertification',
        'products.created_at as createdAt',
        'products.updated_at as updatedAt',
        executor.raw('COALESCE(stock_totals.current_stock, 0) as current_stock')
      )
      .where('products.organization_id', organizationId);
  }

  async function attachRelations(products, organizationId, executor) {
    const rows = Array.isArray(products) ? products : [products];
    const productIds = rows.filter(Boolean).map((product) => product.id);

    if (!productIds.length) {
      return products;
    }

    const [capabilities, channels] = await Promise.all([
      executor('product_service_capabilities')
        .select('product_id as productId', 'service_code as serviceCode', 'enabled')
        .whereIn('product_id', productIds)
        .andWhere('organization_id', organizationId)
        .orderBy('service_code', 'asc'),
      executor('product_channels')
        .select('product_id as productId', 'channel_code as channelCode')
        .whereIn('product_id', productIds)
        .andWhere('organization_id', organizationId)
        .orderBy('channel_code', 'asc')
    ]);

    const capabilitiesByProduct = new Map();
    for (const capability of capabilities) {
      const key = Number(capability.productId);
      const list = capabilitiesByProduct.get(key) || [];
      list.push({
        serviceCode: capability.serviceCode,
        enabled: capability.enabled === 1 || capability.enabled === '1' || capability.enabled === true
      });
      capabilitiesByProduct.set(key, list);
    }

    const channelsByProduct = new Map();
    for (const channel of channels) {
      const key = Number(channel.productId);
      const list = channelsByProduct.get(key) || [];
      list.push(channel.channelCode);
      channelsByProduct.set(key, list);
    }

    const enrichedRows = rows.map((product) => {
      if (!product) return product;
      return {
        ...product,
        serviceCapabilities: capabilitiesByProduct.get(Number(product.id)) || [],
        channels: channelsByProduct.get(Number(product.id)) || []
      };
    });

    return Array.isArray(products) ? enrichedRows : enrichedRows[0];
  }

  async function syncServiceCapabilities(productId, payload, executor) {
    const capabilities = Array.isArray(payload.serviceCapabilities) ? payload.serviceCapabilities : [];

    await executor('product_service_capabilities')
      .where({ product_id: productId, organization_id: payload.organizationId })
      .del();

    if (!capabilities.length) {
      return;
    }

    const rows = capabilities.map((capability) => ({
      product_id: productId,
      service_code: capability.serviceCode,
      enabled: capability.enabled !== false,
      tenant_id: payload.tenantId,
      organization_id: payload.organizationId,
      created_at: executor.fn.now(),
      updated_at: executor.fn.now()
    }));

    await executor('product_service_capabilities').insert(rows);
  }

  async function syncProductChannels(productId, payload, executor) {
    const channels = Array.isArray(payload.channels) ? payload.channels : [];

    await executor('product_channels')
      .where({ product_id: productId, organization_id: payload.organizationId })
      .del();

    if (!channels.length) {
      return;
    }

    const rows = channels.map((channelCode) => ({
      product_id: productId,
      channel_code: channelCode,
      tenant_id: payload.tenantId,
      organization_id: payload.organizationId,
      created_at: executor.fn.now(),
      updated_at: executor.fn.now()
    }));

    await executor('product_channels').insert(rows);
  }

  return {
/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async list(organizationId, executor = db) {
      const rows = await buildBaseProductQuery(executor, organizationId)
        .orderBy('products.name', 'asc');

      return attachRelations(rows.map(normalizeDbProduct), organizationId, executor);
    },

    

/**
 * Recherche un enregistrement du module Products par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Products par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findById(id, organizationId, executor = db) {
      const row = await buildBaseProductQuery(executor, organizationId)
        .where('products.id', id)
        .first();

      return attachRelations(normalizeDbProduct(row), organizationId, executor);
    },

/**
 * Recherche un enregistrement du module Products par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Products par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findBySku(sku, organizationId, executor = db) {
      const row = await buildBaseProductQuery(executor, organizationId)
        .where('products.sku', sku)
        .first();

      return attachRelations(normalizeDbProduct(row), organizationId, executor);
    },

/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listManufacturers(organizationId, executor = db) {
      return executor('manufacturers')
        .select(
          'id',
          'name',
          'country',
          'who_prequalified as whoPrequalified',
          'certification',
          'created_at as createdAt',
          'updated_at as updatedAt'
        )
        .where({ organization_id: organizationId })
        .orderBy('name', 'asc');
    },

/**
 * Recherche un enregistrement du module Products par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Products par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findManufacturerByName(name, organizationId, executor = db) {
      return executor('manufacturers')
        .select('id', 'name', 'country', 'who_prequalified as whoPrequalified', 'certification')
        .where({ organization_id: organizationId })
        .andWhereRaw('LOWER(name) = LOWER(?)', [name])
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createManufacturer(payload, executor = db) {
      const fields = {
        tenant_id: payload.tenantId,
        organization_id: payload.organizationId,
        name: payload.name,
        country: payload.country || null,
        who_prequalified: Boolean(payload.whoPrequalified),
        certification: payload.certification || {},
        created_at: executor.fn.now(),
        updated_at: executor.fn.now()
      };

      const insertResult = ["pg", "postgresql"].includes(executor.client?.config?.client)
        ? await executor('manufacturers').insert(fields).returning(["id"])
        : await executor('manufacturers').insert(fields);

      const id = Array.isArray(insertResult)
        ? insertResult[0]?.id ?? insertResult[0]
        : insertResult?.rows?.[0]?.id ?? insertResult?.id ?? null;

      return executor('manufacturers')
        .select('id', 'name', 'country', 'who_prequalified as whoPrequalified', 'certification')
        .where({ id, organization_id: payload.organizationId })
        .first();
    },


/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, executor = db) {
      const fields = {
        ...productFields(payload),
        ...organizationColumns(payload),
        ...tenantColumns(payload),
        ...auditColumns(payload)
      };

      const insertResult = ["pg", "postgresql"].includes(executor.client?.config?.client)
        ? await executor('products').insert(fields).returning(["id"])
        : await executor('products').insert(fields);

      const id = Array.isArray(insertResult)
        ? insertResult[0]?.id ?? insertResult[0]
        : insertResult?.rows?.[0]?.id ?? insertResult?.id ?? null;

      if (id === null || id === undefined) {
        throw new Error("Impossible de recuperer l'identifiant du produit insere");
      }

      if (payload.serviceCapabilities) {
        await syncServiceCapabilities(id, payload, executor);
      }

      if (payload.channels) {
        await syncProductChannels(id, payload, executor);
      }

      return this.findById(id, payload.organizationId, executor);
    },

/**
 * Met à jour un enregistrement existant du module Products.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Products.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor = db) {
      const fields = {
        ...productFields(payload),
        ...auditColumns(payload)
      };

      await executor('products')
        .where({ id, organization_id: organizationId })
        .update({
          ...fields,
          updated_at: executor.fn.now(),
          sync_version: executor.raw('sync_version + 1')
        });

      if (payload.serviceCapabilities) {
        await syncServiceCapabilities(id, payload, executor);
      }

      if (payload.channels) {
        await syncProductChannels(id, payload, executor);
      }

      return this.findById(id, organizationId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Products.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Products.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor('products').where({ id, organization_id: organizationId }).del();
    }
  };
}

module.exports = buildProductsRepository;
