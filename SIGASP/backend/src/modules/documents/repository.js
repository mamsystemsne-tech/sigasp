/**
 * Repository layer for documents.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildDocumentsRepository(db) {
  function tenantColumns(payload) {
    return payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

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
    list(organizationId, filters = {}, executor = db) {
      let query = executor("documents")
        .where({ organization_id: organizationId })
        .select(
          "id",
          "name",
          "original_name as originalName",
          "mime_type as mimeType",
          "size_bytes as sizeBytes",
          "file_path as filePath",
          "file_url as fileUrl",
          "type",
          "linked_module as linkedModule",
          "linked_entity_id as linkedEntityId",
          "description",
          "status",
          "metadata",
          "uploaded_by as uploadedBy",
          "created_at as createdAt",
          "updated_at as updatedAt"
        );

      if (filters.type) {
        query = query.where("type", filters.type);
      }

      if (filters.linkedModule) {
        query = query.where("linked_module", filters.linkedModule);
      }

      if (filters.linkedEntityId) {
        query = query.where("linked_entity_id", filters.linkedEntityId);
      }

      if (filters.status) {
        query = query.where("status", filters.status);
      }

      return query.orderBy("created_at", "desc");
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
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, {}, executor).where("documents.id", id).first();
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
    create(payload, executor = db) {
      return executor("documents")
        .insert({
          organization_id: payload.organizationId,
          ...tenantColumns(payload),
          name: payload.name,
          original_name: payload.originalName,
          mime_type: payload.mimeType,
          size_bytes: payload.sizeBytes,
          file_path: payload.filePath,
          file_url: payload.fileUrl || payload.filePath,
          type: payload.type || "OTHER",
          linked_module: payload.linkedModule,
          linked_entity_id: payload.linkedEntityId,
          linked_id: payload.linkedEntityId,
          file_name: payload.name,
          file_size: payload.sizeBytes,
          description: payload.description,
          status: payload.status || "UPLOADED",
          metadata: JSON.stringify(payload.metadata || {}),
          uploaded_by: payload.uploadedBy
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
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
    update(id, organizationId, payload, executor = db) {
      return executor("documents")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.description !== undefined ? { description: payload.description } : {}),
          ...(payload.type !== undefined ? { type: payload.type } : {}),
          ...(payload.linkedModule !== undefined ? { linked_module: payload.linkedModule } : {}),
          ...(payload.linkedEntityId !== undefined ? { linked_entity_id: payload.linkedEntityId } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.metadata !== undefined ? { metadata: JSON.stringify(payload.metadata) } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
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
    remove(id, organizationId, executor = db) {
      return executor("documents").where({ id, organization_id: organizationId }).del();
    },

    // Méthodes pour lier des documents à des entités
/**
 * Recherche un enregistrement du module Documents par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findByEntity(organizationId, linkedModule, linkedEntityId, executor = db) {
      return this.list(organizationId, { linkedModule, linkedEntityId }, executor);    },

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
    async createAttachment(payload, executor = db) {
      const [created] = await executor('document_attachments')
        .insert({
          organization_id: payload.organizationId,
          tenant_id: payload.tenantId,
          document_id: payload.documentId,
          name: payload.name,
          original_name: payload.originalName,
          mime_type: payload.mimeType,
          size_bytes: payload.sizeBytes,
          file_path: payload.filePath,
          file_url: payload.fileUrl || payload.filePath,
          metadata: JSON.stringify(payload.metadata || {}),
          status: payload.status || 'UPLOADED',
          uploaded_by: payload.uploadedBy
        })
        .returning(['id']);
      return this.findAttachmentById(created.id, payload.organizationId, executor);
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
    async findAttachmentById(id, organizationId, executor = db) {
      return executor('document_attachments')
        .where({ id, organization_id: organizationId })
        .first();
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
    async listAttachments(organizationId, documentId, executor = db) {
      return executor('document_attachments')
        .where({ organization_id: organizationId, document_id: documentId })
        .orderBy('created_at', 'desc');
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
    async createVersion(payload, executor = db) {
      const [created] = await executor('document_versions')
        .insert({
          organization_id: payload.organizationId,
          tenant_id: payload.tenantId,
          document_id: payload.documentId,
          version_number: payload.versionNumber,
          change_summary: payload.changeSummary,
          file_path: payload.filePath,
          file_url: payload.fileUrl,
          metadata: JSON.stringify(payload.metadata || {}),
          created_by: payload.createdBy
        })
        .returning(['id']);
      return this.findVersionById(created.id, payload.organizationId, executor);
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
    async findVersionById(id, organizationId, executor = db) {
      return executor('document_versions')
        .where({ id, organization_id: organizationId })
        .first();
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
    async listVersions(organizationId, documentId, executor = db) {
      return executor('document_versions')
        .where({ organization_id: organizationId, document_id: documentId })
        .orderBy('version_number', 'desc');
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
    async createLink(payload, executor = db) {
      const [created] = await executor('document_links')
        .insert({
          organization_id: payload.organizationId,
          tenant_id: payload.tenantId,
          source_document_id: payload.sourceDocumentId,
          target_document_id: payload.targetDocumentId,
          relation_type: payload.relationType,
          created_by: payload.createdBy
        })
        .returning(['id']);
      return this.findLinkById(created.id, payload.organizationId, executor);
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
    async findLinkById(id, organizationId, executor = db) {
      return executor('document_links')
        .where({ id, organization_id: organizationId })
        .first();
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
    async listLinks(organizationId, documentId, executor = db) {
      return executor('document_links')
        .where(function () {
          this.where({ organization_id: organizationId, source_document_id: documentId })
            .orWhere({ organization_id: organizationId, target_document_id: documentId });
        })
        .orderBy('created_at', 'desc');    }
  };
}

module.exports = buildDocumentsRepository;
