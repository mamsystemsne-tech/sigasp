/**
 * Service layer for documents.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { getTenantContext } = require("../../common/tenant");
const { validate } = require("../../common/validation");

const documentSchema = z.object({
  name: z.string().min(1).max(255),
  originalName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  sizeBytes: z.coerce.number().int().positive(),
  filePath: z.string().min(1),
  fileUrl: z.string().url().optional(),
  type: z.enum([
    "INVOICE", "RECEIPT", "CONTRACT", "CERTIFICATE", "REPORT", "IMAGE", "OTHER"
  ]).default("OTHER"),
  linkedModule: z.string().optional(),
  linkedEntityId: z.coerce.number().int().positive().optional(),
  description: z.string().optional(),
  status: z.enum(["UPLOADED", "PROCESSING", "PROCESSED", "ERROR"]).default("UPLOADED"),
  metadata: z.record(z.any()).default({})
});

const documentUpdateSchema = documentSchema.partial().omit({
  originalName: true,
  mimeType: true,
  sizeBytes: true,
  filePath: true,
  uploadedBy: true
});

function buildDocumentsService({ documentsRepository }) {
  return {
/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, filters = {}) {
      return documentsRepository.list(organizationId, filters);
    },

/**
 * Retourne un enregistrement du module Documents par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Documents par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId) {
      const document = await documentsRepository.findById(id, organizationId);

      if (!document) {
        throw createError("Document introuvable", 404);
      }

      return document;
    },

/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, organizationContext, uploadedBy, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(documentSchema, payload);
      return documentsRepository.create({ ...input, organizationId, tenantId, uploadedBy }, executor);
    },

/**
 * Met à jour un enregistrement existant du module Documents.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Documents.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor) {
      const input = validate(documentUpdateSchema, payload);
      const current = await documentsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Document introuvable", 404);
      }

      return documentsRepository.update(id, organizationId, input, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Documents.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Documents.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const current = await documentsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Document introuvable", 404);
      }

      await documentsRepository.remove(id, organizationId, executor);
      return { deleted: true };
    },

/**
 * Recherche un enregistrement du module Documents par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Documents par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    async findByEntity(organizationId, linkedModule, linkedEntityId) {
      return documentsRepository.findByEntity(organizationId, linkedModule, linkedEntityId);
    },

/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createAttachment(payload, organizationContext, uploadedBy, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      return documentsRepository.createAttachment({
        ...payload,
        organizationId,
        tenantId,
        uploadedBy
      }, executor);
    },

/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listAttachments(organizationId, documentId) {
      return documentsRepository.listAttachments(organizationId, documentId);
    },

/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createVersion(payload, organizationContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      return documentsRepository.createVersion({
        ...payload,
        organizationId,
        tenantId,
        createdBy
      }, executor);
    },

/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listVersions(organizationId, documentId) {
      return documentsRepository.listVersions(organizationId, documentId);
    },

/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createLink(payload, organizationContext, createdBy, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      return documentsRepository.createLink({
        ...payload,
        organizationId,
        tenantId,
        createdBy
      }, executor);
    },

/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Documents.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listLinks(organizationId, documentId) {
      return documentsRepository.listLinks(organizationId, documentId);
    },

    // Méthodes métier pour les types de documents courants
/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createInvoice(organizationContext, purchaseId, fileData, uploadedBy, executor) {
      return this.create({
        ...fileData,
        type: "INVOICE",
        linkedModule: "purchases",
        linkedEntityId: purchaseId,
        description: `Facture pour la commande ${purchaseId}`
      }, organizationContext, uploadedBy, executor);
    },

/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Documents.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createReceipt(organizationContext, paymentId, fileData, uploadedBy, executor) {
      return this.create({
        ...fileData,
        type: "RECEIPT",
        linkedModule: "payments",
        linkedEntityId: paymentId,
        description: `Reçu pour le paiement ${paymentId}`
      }, organizationContext, uploadedBy, executor);
    }
  };
}

module.exports = buildDocumentsService;
