const path = require("node:path");
// Explicit process variables (CI, Playwright and production) must take
// precedence over developer defaults in `.env`.
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });
const { NestFactory } = require("@nestjs/core");
const { AppModule } = require("./app.module");
const { createRateLimiter } = require("./common/rate-limit");

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use((request, response, next) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    response.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
    next();
  });
  const authRateLimiter = createRateLimiter({
    limit: Number(process.env.AUTH_RATE_LIMIT || 10),
    windowMs: Number(process.env.AUTH_RATE_WINDOW_MS || 60_000)
  });
  app.use((request, response, next) => {
    if (request.path === "/api/auth/login" || request.path === "/api/auth/signup") return authRateLimiter(request, response, next);
    next();
  });
  app.enableCors({ origin: [process.env.WEB_ORIGIN || "http://localhost:3000", "http://127.0.0.1:3000"] });
  app.setGlobalPrefix("api");
  await app.listen(process.env.PORT || 3001);
}
bootstrap();
