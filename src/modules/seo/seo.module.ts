import { Module } from '@nestjs/common';
import { SeoPublicController } from './seo.controller';
import { SeoService } from './seo.service';

@Module({
  controllers: [SeoPublicController],
  providers: [SeoService],
  exports: [SeoService],
})
export class SeoModule {}