const { Module } = require("@nestjs/common");
const { HealthModule } = require("./modules/health/health.module");
const { InvoicesModule } = require("./modules/invoices/invoices.module");
const { MessagesModule } = require("./modules/messages/messages.module");
const { ContactsModule } = require("./modules/contacts/contacts.module");
const { DatabaseModule } = require("./database/database.module");
const { AuthModule } = require("./common/auth.module");
const { AuthModule: AuthHttpModule } = require("./modules/auth/auth.module");
const { UsersModule } = require("./modules/users/users.module");
const { CalendarModule } = require("./modules/calendar/calendar.module");
const { ChatModule } = require("./modules/chat/chat.module");
const { DashboardModule } = require("./modules/dashboard/dashboard.module");

class AppModule {}
Module({ imports: [DatabaseModule, AuthModule, HealthModule, AuthHttpModule, UsersModule, InvoicesModule, MessagesModule, CalendarModule, ChatModule, ContactsModule, DashboardModule] })(AppModule);
module.exports = { AppModule };
