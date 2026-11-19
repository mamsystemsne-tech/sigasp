const { Controller, Get, Req, Module, Inject, Injectable } = require("@nestjs/common");
const { AuthService } = require("../../common/auth.service");
const databaseDate = value => value instanceof Date ? value : new Date(`${value}T00:00:00Z`);

class DashboardRepository {
  constructor(db) { this.db = db; }

  async summary(userId) {
    const [invoice, unread, contacts, upcoming] = await Promise.all([
      this.db("invoices").where({ owner_id: userId }).sum({ total: "amount" }).first(),
      this.db("messages").where({ recipient_id: userId }).whereNull("read_at").count({ count: "id" }).first(),
      this.db("contacts").where({ owner_id: userId }).count({ count: "id" }).first(),
      this.db("events").where({ owner_id: userId }).where("starts_at", ">", new Date()).count({ count: "id" }).first()
    ]);
    return {
      invoiceTotal: Number(invoice?.total || 0),
      unreadMessages: Number(unread?.count || 0),
      contacts: Number(contacts?.count || 0),
      upcomingEvents: Number(upcoming?.count || 0)
    };
  }

  async v2(userId) {
    const now = new Date();
    const yearStart = `${now.getUTCFullYear()}-01-01`;
    const yearEnd = `${now.getUTCFullYear() + 1}-01-01`;
    const [summaryResult, invoicesResult, products, authors] = await Promise.all([
      this.summary(userId),
      this.db("invoices").where({ owner_id: userId }).where("issued_on", ">=", yearStart).where("issued_on", "<", yearEnd).select("issued_on", "amount", "status"),
      this.db("products").where({ owner_id: userId }).orderBy("created_at", "desc").limit(10).select("id", "name", "category", "description", "photo_path", "stock_status"),
      this.db("contacts").where({ owner_id: userId }).orderBy("created_at", "desc").limit(3).select("id", "name", "email", "status")
    ]);
    const summary = summaryResult ?? { invoiceTotal: 0, unreadMessages: 0, contacts: 0, upcomingEvents: 0 };
    const invoices = Array.isArray(invoicesResult) ? invoicesResult : [];
    const monthlySales = Array.from({ length: 12 }, (_, index) => ({ month: index + 1, total: 0 }));
    let paidTotal = 0;
    for (const invoice of invoices) {
      if (!invoice || !invoice.issued_on) continue;
      const month = databaseDate(invoice.issued_on).getUTCMonth();
      if (!Number.isInteger(month) || !monthlySales[month]) continue;
      monthlySales[month].total += Number(invoice.amount || 0);
      if (invoice.status === "paid") paidTotal += Number(invoice.amount || 0);
    }
    return {
      summary,
      monthlySales,
      salesStatus: { paid: paidTotal, pending: Math.max(0, Number(summary.invoiceTotal || 0) - paidTotal) },
      authors,
      products
    };
  }

  async v3(userId) {
    const data = await this.v2(userId);
    const [events, products, contacts] = await Promise.all([
      this.db("events").where({ owner_id: userId }).count({ count: "id" }).first(),
      this.db("products").where({ owner_id: userId }).count({ count: "id" }).first(),
      this.db("contacts").where({ owner_id: userId }).count({ count: "id" }).first()
    ]);
    return {
      summary: data.summary,
      products: data.products,
      contacts: data.authors,
      networkStats: [
        { label: "Backups", value: `Total: ${Number(events?.count || 0)}` },
        { label: "Databases", value: `Total: ${Number(products?.count || 0)}` },
        { label: "Space used", value: `Total: ${Number(products?.count || 0)} items` },
        { label: "Contacts", value: `Total: ${Number(contacts?.count || 0)}` }
      ]
    };
  }

  async v4(userId) {
    const data = await this.v2(userId);
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const lastMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const [invoices, contacts] = await Promise.all([
      this.db("invoices").where({ owner_id: userId }).select("issued_on", "amount"),
      this.db("contacts").where({ owner_id: userId }).count({ count: "id" }).first()
    ]);
    const totals = invoices.reduce((result, invoice) => {
      const issuedOn = databaseDate(invoice.issued_on);
      const amount = Number(invoice.amount || 0);
      if (issuedOn >= monthStart) result.currentMonth += amount;
      else if (issuedOn >= lastMonthStart) result.lastMonth += amount;
      if (issuedOn >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)) result.currentWeek += amount;
      return result;
    }, { currentMonth: 0, currentWeek: 0, lastMonth: 0 });
    return {
      summary: data.summary,
      products: data.products,
      monthlySales: data.monthlySales,
      activityStats: [
        { label: "Invoices", value: invoices.length },
        { label: "Contacts", value: Number(contacts?.count || 0) },
        { label: "Unread messages", value: data.summary.unreadMessages }
      ],
      ...totals
    };
  }
}

class DashboardController {
  constructor(repo, auth) { this.repo = repo; this.auth = auth; }
  async summary(req) { const user = await this.auth.userFor(req); return this.repo.summary(user.id); }
  async v2(req) { const user = await this.auth.userFor(req); return this.repo.v2(user.id); }
  async v3(req) { const user = await this.auth.userFor(req); return this.repo.v3(user.id); }
  async v4(req) { const user = await this.auth.userFor(req); return this.repo.v4(user.id); }
}

Controller("dashboard")(DashboardController);
[["summary", "summary"], ["v2", "v2"], ["v3", "v3"], ["v4", "v4"]].forEach(([method, path]) => {
  Get(path)(DashboardController.prototype, method, Object.getOwnPropertyDescriptor(DashboardController.prototype, method));
  Req()(DashboardController.prototype, method, 0);
});
Injectable()(DashboardRepository);
Inject("KNEX")(DashboardRepository, undefined, 0);
Inject(DashboardRepository)(DashboardController, undefined, 0);
Inject(AuthService)(DashboardController, undefined, 1);
class DashboardModule {}
Module({ controllers: [DashboardController], providers: [DashboardRepository] })(DashboardModule);
module.exports = { DashboardModule, DashboardRepository };
