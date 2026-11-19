/**
 * Core event definitions: index.js.
 *
 * Expose le bus d'événements central et la liste des événements
 * métiers standardisés utilisés dans l'application.
 */

const { EventBus, eventBus } = require('./eventBus');

const EnterpriseEvents = Object.freeze({
  PurchaseApproved: 'PurchaseApproved',
  StockReserved: 'StockReserved',
  GoodsReceived: 'GoodsReceived',
  InvoiceCreated: 'InvoiceCreated',
  PaymentProcessed: 'PaymentProcessed',
  LedgerPosted: 'LedgerPosted',
  AuditLogged: 'AuditLogged',
  NotificationSent: 'NotificationSent',
  SalesOrderApproved: 'SalesOrderApproved',
  CashSessionClosed: 'CashSessionClosed',
  ComplianceFindingCreated: 'ComplianceFindingCreated'
});

module.exports = {
  EnterpriseEvents,
  EventBus,
  eventBus
};
