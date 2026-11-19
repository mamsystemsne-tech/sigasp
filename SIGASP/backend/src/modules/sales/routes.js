/**
 * Sales routes module.
 *
 * Expose les endpoints REST pour le domaine Sales.
 * Chaque route est sécurisée avec l'authentification et les permissions
 * spécifiques à Sales. Les routes délèguent la logique métier au service
 * Sales, et la persistence au repository Sales.
 */
const buildSalesRepository = require('./repository');
const buildSalesService = require('./service');
const { idParamSchema } = require('../../common/httpSchemas');

async function salesRoutes(fastify) {
  const repository = buildSalesRepository(fastify.db);
  const service = buildSalesService({ salesRepository: repository });

  const customerGroupCreateBodySchema = {
    type: 'object',
    required: ['code', 'name'],
    additionalProperties: false,
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 80 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      description: { type: 'string' }
    }
  };

  const customerGroupUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 80 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      description: { type: 'string' }
    }
  };

  const customerCreateBodySchema = {
    type: 'object',
    required: ['code', 'name'],
    additionalProperties: false,
    properties: {
      customerGroupId: { type: 'integer', minimum: 1 },
      code: { type: 'string', minLength: 2, maxLength: 80 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      type: { type: 'string', enum: ['ORGANIZATION', 'INDIVIDUAL'] },
      status: { type: 'string', maxLength: 50 },
      email: { type: ['string', 'null'], format: 'email' },
      phone: { type: ['string', 'null'] },
      address: { type: ['string', 'null'] }
    }
  };

  const customerUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      customerGroupId: { type: 'integer', minimum: 1 },
      code: { type: 'string', minLength: 2, maxLength: 80 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      type: { type: 'string', enum: ['ORGANIZATION', 'INDIVIDUAL'] },
      status: { type: 'string', maxLength: 50 },
      email: { type: ['string', 'null'], format: 'email' },
      phone: { type: ['string', 'null'] },
      address: { type: ['string', 'null'] }
    }
  };

  const customerContactCreateBodySchema = {
    type: 'object',
    required: ['customerId', 'name'],
    additionalProperties: false,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      email: { type: ['string', 'null'], format: 'email' },
      phone: { type: ['string', 'null'] },
      role: { type: ['string', 'null'], maxLength: 120 },
      isPrimary: { type: 'boolean' }
    }
  };

  const customerContactUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 255 },
      email: { type: ['string', 'null'], format: 'email' },
      phone: { type: ['string', 'null'] },
      role: { type: ['string', 'null'], maxLength: 120 },
      isPrimary: { type: 'boolean' }
    }
  };

  const priceListCreateBodySchema = {
    type: 'object',
    required: ['code', 'name'],
    additionalProperties: false,
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 80 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      currency: { type: 'string', maxLength: 10 },
      validFrom: { type: ['string', 'null'] },
      validTo: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 }
    }
  };

  const priceListUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 80 },
      name: { type: 'string', minLength: 2, maxLength: 255 },
      currency: { type: 'string', maxLength: 10 },
      validFrom: { type: ['string', 'null'] },
      validTo: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 }
    }
  };

  const salesLineItemSchema = {
    type: 'object',
    required: ['productId', 'quantity', 'unitPrice'],
    additionalProperties: false,
    properties: {
      productId: { type: 'integer', minimum: 1 },
      quantity: { type: 'number', minimum: 1 },
      unitPrice: { type: 'number', minimum: 0 }
    }
  };

  const salesQuotationCreateBodySchema = {
    type: 'object',
    required: ['customerId', 'reference', 'items'],
    additionalProperties: false,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      quotationDate: { type: ['string', 'null'] },
      validUntil: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      currency: { type: 'string', maxLength: 10 },
      notes: { type: ['string', 'null'] },
      items: { type: 'array', minItems: 1, items: salesLineItemSchema }
    }
  };

  const salesQuotationUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      quotationDate: { type: ['string', 'null'] },
      validUntil: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      currency: { type: 'string', maxLength: 10 },
      notes: { type: ['string', 'null'] },
      items: { type: 'array', minItems: 1, items: salesLineItemSchema }
    }
  };

  const salesOrderItemSchema = {
    type: 'object',
    required: ['productId', 'quantity', 'unitPrice'],
    additionalProperties: false,
    properties: {
      productId: { type: 'integer', minimum: 1 },
      quantity: { type: 'number', minimum: 1 },
      unitPrice: { type: 'number', minimum: 0 }
    }
  };

  const salesOrderCreateBodySchema = {
    type: 'object',
    required: ['customerId', 'reference', 'items'],
    additionalProperties: false,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      quotationId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      orderDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      totalAmount: { type: 'number', minimum: 0 },
      currency: { type: 'string', maxLength: 10 },
      items: { type: 'array', minItems: 1, items: salesOrderItemSchema }
    }
  };

  const salesOrderUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      quotationId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      orderDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      totalAmount: { type: 'number', minimum: 0 },
      currency: { type: 'string', maxLength: 10 },
      items: { type: 'array', minItems: 1, items: salesOrderItemSchema }
    }
  };

  const salesDeliveryItemSchema = {
    type: 'object',
    required: ['productId', 'quantity'],
    additionalProperties: false,
    properties: {
      productId: { type: 'integer', minimum: 1 },
      lotId: { type: ['integer', 'null'] },
      quantity: { type: 'number', minimum: 1 }
    }
  };

  const salesDeliveryCreateBodySchema = {
    type: 'object',
    required: ['salesOrderId', 'reference', 'items'],
    additionalProperties: false,
    properties: {
      salesOrderId: { type: 'integer', minimum: 1 },
      warehouseId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      deliveryDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      items: { type: 'array', minItems: 1, items: salesDeliveryItemSchema }
    }
  };

  const salesDeliveryUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      salesOrderId: { type: 'integer', minimum: 1 },
      warehouseId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      deliveryDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      items: { type: 'array', minItems: 1, items: salesDeliveryItemSchema }
    }
  };

  const salesReturnItemSchema = {
    type: 'object',
    required: ['productId', 'quantity'],
    additionalProperties: false,
    properties: {
      productId: { type: 'integer', minimum: 1 },
      quantity: { type: 'number', minimum: 1 }
    }
  };

  const salesReturnCreateBodySchema = {
    type: 'object',
    required: ['customerId', 'reference', 'items'],
    additionalProperties: false,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      salesOrderId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      returnDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      reason: { type: ['string', 'null'] },
      items: { type: 'array', minItems: 1, items: salesReturnItemSchema }
    }
  };

  const salesReturnUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      salesOrderId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      returnDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      reason: { type: ['string', 'null'] },
      items: { type: 'array', minItems: 1, items: salesReturnItemSchema }
    }
  };

  const salesInvoiceCreateBodySchema = {
    type: 'object',
    required: ['customerId', 'reference'],
    additionalProperties: false,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      salesOrderId: { type: 'integer', minimum: 1 },
      paymentTermId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      invoiceDate: { type: ['string', 'null'] },
      dueDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      totalAmount: { type: 'number', minimum: 0 },
      currency: { type: 'string', maxLength: 10 },
      notes: { type: ['string', 'null'] }
    }
  };

  const salesInvoiceUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      salesOrderId: { type: 'integer', minimum: 1 },
      paymentTermId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      invoiceDate: { type: ['string', 'null'] },
      dueDate: { type: ['string', 'null'] },
      status: { type: 'string', maxLength: 50 },
      totalAmount: { type: 'number', minimum: 0 },
      currency: { type: 'string', maxLength: 10 },
      notes: { type: ['string', 'null'] }
    }
  };

  const salesCreditNoteCreateBodySchema = {
    type: 'object',
    required: ['customerId', 'reference', 'amount'],
    additionalProperties: false,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      salesInvoiceId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      creditNoteDate: { type: ['string', 'null'] },
      amount: { type: 'number', minimum: 0 },
      status: { type: 'string', maxLength: 50 },
      reason: { type: ['string', 'null'] }
    }
  };

  const salesCreditNoteUpdateBodySchema = {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      customerId: { type: 'integer', minimum: 1 },
      salesInvoiceId: { type: 'integer', minimum: 1 },
      reference: { type: 'string', minLength: 2, maxLength: 120 },
      creditNoteDate: { type: ['string', 'null'] },
      amount: { type: 'number', minimum: 0 },
      status: { type: 'string', maxLength: 50 },
      reason: { type: ['string', 'null'] }
    }
  };

  const resources = [
    { name: 'customer_groups', table: 'customer_groups', description: 'Segmentation clients' },
    { name: 'customers', table: 'customers', description: 'Prospects et clients' },
    { name: 'contacts', table: 'customer_contacts', description: 'Contacts clients' },
    { name: 'price_lists', table: 'price_lists', description: 'Catalogues de prix' },
    { name: 'quotations', table: 'sales_quotations', description: 'Devis clients' },
    { name: 'sales_orders', table: 'sales_orders', description: 'Commandes clients' },
    { name: 'deliveries', table: 'sales_deliveries', description: 'Livraisons clients' },
    { name: 'returns', table: 'sales_returns', description: 'Retours clients' },
    { name: 'credit_notes', table: 'sales_credit_notes', description: 'Avoirs clients' },
    { name: 'sales_invoices', table: 'sales_invoices', description: 'Factures de vente' }
  ];

  // Endpoint module de découverte
  fastify.get('/', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les ressources du domaine Sales et leurs workflows',
      tags: ['Sales']
    }
  }, async () => ({
    module: 'Sales',
    resources: resources.map(({ name, table, description }) => ({ name, table, description })),
    workflows: ['Prospect', 'Client', 'Devis', 'Commande', 'Préparation', 'Livraison', 'Facture', 'Paiement', 'Clôture']
  }));

  // Customer group routes
  fastify.get('/customer-groups', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les groupes clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listCustomerGroups(request.user.organizationId, trx)));

  fastify.post('/customer-groups', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un groupe client',
      tags: ['Sales'],
      body: customerGroupCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createCustomerGroup(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/customer-groups/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un groupe client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getCustomerGroupById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/customer-groups/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un groupe client',
      tags: ['Sales'],
      params: idParamSchema,
      body: customerGroupUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateCustomerGroup(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/customer-groups/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un groupe client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeCustomerGroup(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Customer routes
  fastify.get('/customers', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les clients et prospects',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listCustomers(request.user.organizationId, trx)));

  fastify.post('/customers', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un client ou prospect',
      tags: ['Sales'],
      body: customerCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createCustomer(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/customers/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getCustomerById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/customers/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un client',
      tags: ['Sales'],
      params: idParamSchema,
      body: customerUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateCustomer(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/customers/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeCustomer(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Customer contact routes
  fastify.get('/customer-contacts', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les contacts clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listCustomerContacts(request.user.organizationId, trx)));

  fastify.post('/customer-contacts', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un contact client',
      tags: ['Sales'],
      body: customerContactCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createCustomerContact(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/customer-contacts/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un contact client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getCustomerContactById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/customer-contacts/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un contact client',
      tags: ['Sales'],
      params: idParamSchema,
      body: customerContactUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateCustomerContact(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/customer-contacts/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un contact client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeCustomerContact(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Price list routes
  fastify.get('/price-lists', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les catalogues de prix',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listPriceLists(request.user.organizationId, trx)));

  fastify.post('/price-lists', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un catalogue de prix',
      tags: ['Sales'],
      body: priceListCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createPriceList(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/price-lists/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un catalogue de prix par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getPriceListById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/price-lists/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un catalogue de prix',
      tags: ['Sales'],
      params: idParamSchema,
      body: priceListUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updatePriceList(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/price-lists/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un catalogue de prix',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removePriceList(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Sales quotation routes
  fastify.get('/quotations', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les devis clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listSalesQuotations(request.user.organizationId, trx)));

  fastify.post('/quotations', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un devis client',
      tags: ['Sales'],
      body: salesQuotationCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createSalesQuotation(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/quotations/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un devis client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getSalesQuotationById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/quotations/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un devis client',
      tags: ['Sales'],
      params: idParamSchema,
      body: salesQuotationUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateSalesQuotation(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/quotations/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un devis client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeSalesQuotation(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Sales order routes
  fastify.get('/sales-orders', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les commandes clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listSalesOrders(request.user.organizationId, trx)));

  fastify.post('/sales-orders', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer une commande client',
      tags: ['Sales'],
      body: salesOrderCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createSalesOrder(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/sales-orders/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir une commande client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getSalesOrderById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/sales-orders/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour une commande client',
      tags: ['Sales'],
      params: idParamSchema,
      body: salesOrderUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateSalesOrder(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/sales-orders/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer une commande client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeSalesOrder(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Sales delivery routes
  fastify.get('/deliveries', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les livraisons clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listSalesDeliveries(request.user.organizationId, trx)));

  fastify.post('/deliveries', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer une livraison client',
      tags: ['Sales'],
      body: salesDeliveryCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createSalesDelivery(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/deliveries/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir une livraison client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getSalesDeliveryById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/deliveries/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour une livraison client',
      tags: ['Sales'],
      params: idParamSchema,
      body: salesDeliveryUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateSalesDelivery(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/deliveries/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer une livraison client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeSalesDelivery(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Sales return routes
  fastify.get('/returns', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les retours clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listSalesReturns(request.user.organizationId, trx)));

  fastify.post('/returns', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un retour client',
      tags: ['Sales'],
      body: salesReturnCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createSalesReturn(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/returns/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un retour client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getSalesReturnById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/returns/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un retour client',
      tags: ['Sales'],
      params: idParamSchema,
      body: salesReturnUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateSalesReturn(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/returns/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un retour client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeSalesReturn(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Sales invoice routes
  fastify.get('/sales-invoices', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les factures clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listSalesInvoices(request.user.organizationId, trx)));

  fastify.post('/sales-invoices', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer une facture client',
      tags: ['Sales'],
      body: salesInvoiceCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createSalesInvoice(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/sales-invoices/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir une facture client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getSalesInvoiceById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/sales-invoices/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour une facture client',
      tags: ['Sales'],
      params: idParamSchema,
      body: salesInvoiceUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateSalesInvoice(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/sales-invoices/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer une facture client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeSalesInvoice(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  // Sales credit note routes
  fastify.get('/credit-notes', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Lister les avoirs clients',
      tags: ['Sales']
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) => service.listSalesCreditNotes(request.user.organizationId, trx)));

  fastify.post('/credit-notes', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:create')],
    schema: {
      description: 'Créer un avoir client',
      tags: ['Sales'],
      body: salesCreditNoteCreateBodySchema
    }
  }, async (request, reply) => {
    reply.code(201);
    return fastify.withTenantContext(request.user, (trx) =>
      service.createSalesCreditNote(request.body, request.user, Number(request.user.sub), trx)
    );
  });

  fastify.get('/credit-notes/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: 'Obtenir un avoir client par ID',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.getSalesCreditNoteById(Number(request.params.id), request.user.organizationId, trx)
  ));

  fastify.put('/credit-notes/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:update')],
    schema: {
      description: 'Mettre à jour un avoir client',
      tags: ['Sales'],
      params: idParamSchema,
      body: salesCreditNoteUpdateBodySchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.updateSalesCreditNote(Number(request.params.id), request.body, request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.delete('/credit-notes/:id', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:delete')],
    schema: {
      description: 'Supprimer un avoir client',
      tags: ['Sales'],
      params: idParamSchema
    }
  }, async (request) => fastify.withTenantContext(request.user, (trx) =>
    service.removeSalesCreditNote(Number(request.params.id), request.user.organizationId, Number(request.user.sub), trx)
  ));

  fastify.get('/:resource', {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission('sales:read')],
    schema: {
      description: "Obtenir un aperçu tenant-aware d'une ressource du domaine Sales",
      tags: ['Sales'],
      params: {
        type: 'object',
        required: ['resource'],
        additionalProperties: false,
        properties: {
          resource: { type: 'string' }
        }
      }
    }
  }, async (request, reply) => {
    const resource = resources.find((item) => item.name === request.params.resource);
    if (!resource) {
      return reply.code(404).send({ error: 'Ressource inconnue' });
    }

    const query = fastify.db(resource.table).count('* as count');
    if (request.user?.organizationId) {
      query.where({ organization_id: request.user.organizationId });
    }
    query.whereNull('deleted_at');

    const [{ count }] = await query;
    return {
      module: 'Sales',
      resource: resource.name,
      table: resource.table,
      count: Number(count || 0)
    };
  });
}

module.exports = salesRoutes;
