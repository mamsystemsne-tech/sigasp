const { Global, Module } = require("@nestjs/common"); const { AuthService } = require("./auth.service");
class AuthModule {} Global()(AuthModule); Module({ providers: [AuthService], exports: [AuthService] })(AuthModule); module.exports = { AuthModule };
