import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RecipeStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export type SeoManifestDto = {
  siteUrl: string;
  generatedAt: string;
  recipeSlugs: { slug: string; updatedAt: string }[];
  productSlugs: { slug: string; updatedAt: string }[];
};

@Injectable()
export class SeoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  siteUrl(): string {
    const raw =
      this.config.get<string>('publicSiteUrl') ||
      this.config.get<string>('frontendUrl') ||
      'http://localhost:4200';
    return raw.replace(/\/$/, '');
  }

  async getManifest(): Promise<SeoManifestDto> {
    const [recipes, products] = await Promise.all([
      this.prisma.recipe.findMany({
        where: { status: RecipeStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.marketplaceProduct.findMany({
        where: { published: true },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    return {
      siteUrl: this.siteUrl(),
      generatedAt: new Date().toISOString(),
      recipeSlugs: recipes.map((r) => ({
        slug: r.slug,
        updatedAt: r.updatedAt.toISOString(),
      })),
      productSlugs: products.map((p) => ({
        slug: p.slug,
        updatedAt: p.updatedAt.toISOString(),
      })),
    };
  }

  async buildSitemapXml(): Promise<string> {
    const manifest = await this.getManifest();
    const origin = manifest.siteUrl;
    const urls: { loc: string; lastmod?: string; changefreq: string; priority: string }[] = [
      { loc: `${origin}/`, changefreq: 'weekly', priority: '1.0' },
      { loc: `${origin}/tienda`, changefreq: 'weekly', priority: '0.9' },
      { loc: `${origin}/recetas`, changefreq: 'weekly', priority: '0.85' },
      { loc: `${origin}/trace`, changefreq: 'monthly', priority: '0.7' },
    ];

    for (const r of manifest.recipeSlugs) {
      urls.push({
        loc: `${origin}/recetas/${encodeURIComponent(r.slug)}`,
        lastmod: r.updatedAt.slice(0, 10),
        changefreq: 'monthly',
        priority: '0.75',
      });
    }
    for (const p of manifest.productSlugs) {
      urls.push({
        loc: `${origin}/tienda/${encodeURIComponent(p.slug)}`,
        lastmod: p.updatedAt.slice(0, 10),
        changefreq: 'weekly',
        priority: '0.8',
      });
    }

    const body = urls
      .map((u) => {
        const lastmod = u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : '';
        return `  <url>
    <loc>${this.escapeXml(u.loc)}</loc>
    ${lastmod}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
  }

  private escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}