import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipEnvelope } from '../../common/decorators/skip-envelope.decorator';
import { SeoService } from './seo.service';

@ApiTags('public-seo')
@SkipEnvelope()
@Controller('public/seo')
export class SeoPublicController {
  constructor(private readonly seo: SeoService) {}

  @Get('manifest')
  @ApiOperation({
    summary: 'SEO manifest (published recipe and product slugs for sitemap / prerender)',
  })
  manifest() {
    return this.seo.getManifest();
  }

  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @ApiOperation({ summary: 'Dynamic sitemap.xml for the public marketing site' })
  async sitemap(): Promise<string> {
    return this.seo.buildSitemapXml();
  }
}