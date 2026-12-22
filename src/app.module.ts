import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProductsModule } from './modules/products/products.module';
import { ProductSegmentsModule } from './modules/product-segments/product-segments.module';
import { ActorsModule } from './modules/actors/actors.module';
import { TraceabilityModule } from './modules/traceability/traceability.module';
import { LotsModule } from './modules/lots/lots.module';
import { PublicTraceModule } from './modules/public-trace/public-trace.module';
import { RestaurantsModule } from './modules/restaurants/restaurants.module';
import { HealthModule } from './modules/health/health.module';
import { SeoModule } from './modules/seo/seo.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { PaypalModule } from './modules/paypal/paypal.module';
import { RecipesModule } from './modules/recipes/recipes.module';
import { WhatsappModule } from './modules/whatsapp/whatsapp.module';
import { RolesGuard } from './common/guards/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    ProductSegmentsModule,
    ActorsModule,
    LotsModule,
    TraceabilityModule,
    PublicTraceModule,
    RestaurantsModule,
    PaypalModule,
    MarketplaceModule,
    RecipesModule,
    WhatsappModule,
    HealthModule,
    SeoModule,
  ],
  providers: [RolesGuard],
})
export class AppModule {}
