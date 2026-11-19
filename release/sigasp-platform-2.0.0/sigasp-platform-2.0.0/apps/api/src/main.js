require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { ConfigService } = require('@nestjs/config');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
const { AppModule } = require('./app.module');
const { HttpExceptionFilter } = require('./common/http-exception.filter');
const { requestContextMiddleware } = require('./common/request-context.middleware');
async function bootstrap(){
 const app=await NestFactory.create(AppModule,{ bufferLogs:true });
 const config=app.get(ConfigService);
 app.setGlobalPrefix('api/v1'); app.enableShutdownHooks();
 app.use(requestContextMiddleware);
 app.useGlobalFilters(new HttpExceptionFilter());
 const origins=config.get('CORS_ORIGINS').split(',').map(x=>x.trim());
 app.enableCors({origin:origins,credentials:true,exposedHeaders:['x-request-id','x-ratelimit-limit','x-ratelimit-remaining','x-ratelimit-reset']});
 const swaggerConfig=new DocumentBuilder().setTitle('SIGASP API').setDescription('API de gestion intégrée de la chaîne d’approvisionnement').setVersion('2.0.0').addBearerAuth().build();
 SwaggerModule.setup('docs',app,SwaggerModule.createDocument(app,swaggerConfig));
 await app.listen(config.get('PORT'),'0.0.0.0');
}
bootstrap().catch(err=>{console.error(err);process.exit(1)});
