import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventType } from '@prisma/client';
import * as PDFDocument from 'pdfkit';
import { QrService } from './qr.service';
import { fetchTraceReportBrandLogos } from '../label/label-logo.util';
import {
  eventTypeLabel,
  journeyStagesDone,
  packagingLabel,
  presentationLabel,
  sizeGradeLabel,
  traceReportStrings,
  EVENT_ACCENT,
  type TraceJourneyStageId,
  type TraceReportLang,
} from '../label/trace-report-pdf.labels';

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 48;
const MARGIN_TOP = 48;
const MARGIN_BOTTOM = 56;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const BRAND = '#1a237e';
const BRAND_LIGHT = '#e8eaf6';
const TEXT = '#1a1a1a';
const MUTED = '#5c5c5c';
const BORDER = '#c5cae9';
const WHITE = '#ffffff';

export interface TraceReportLot {
  lotCode: string | null;
  product: { name: string | null; sku: string | null; category: string | null };
  presentation: string | null;
  packaging: string | null;
  weightKg: number | null;
  sizeClassification: string | null;
  colorSalmoFan: string | null;
  texture: string | null;
  certifications: string[] | null;
  lotSizeLbs: number | null;
  harvestDate: string | null;
  poolNumber: number | null;
  harvestWeightGrams: number | null;
  origin: {
    farm: { name: string | null; location: string | null };
    lab: { name: string | null; location: string | null };
    maturation: { name: string | null; location: string | null };
    coPacker: { name: string | null; location: string | null };
  };
  deliveryTotals?: {
    initialWeightKg: number;
    initialBoxes: number;
    deliveredWeightKg: number;
    deliveredBoxUnits: number;
    remainingWeightKg: number;
    remainingBoxes: number;
  } | null;
  venueDeliveryTotals?: {
    deliveredWeightKg: number;
    deliveredBoxUnits: number;
  } | null;
}

export interface TraceReportEvent {
  eventType: EventType;
  timestamp: string;
  location: string | null;
  notes: string | null;
  actor: { name: string; type: string | null; location: string | null };
  metadata: Record<string, unknown> | null;
}

export interface TraceReportPdfInput {
  lang: TraceReportLang;
  generatedAt: string;
  traceUrl: string | null;
  lot: TraceReportLot;
  events: TraceReportEvent[];
  restaurant?: { name: string; slug: string };
}

@Injectable()
export class TraceReportPdfService {
  private readonly logger = new Logger(TraceReportPdfService.name);

  constructor(
    private readonly qrService: QrService,
    private readonly configService: ConfigService,
  ) {}

  async generate(input: TraceReportPdfInput): Promise<Buffer> {
    const lang = input.lang === 'en' ? 'en' : 'es';
    const L = traceReportStrings(lang);
    const brandName =
      this.configService.get<string>('labelBrandName')?.trim() || 'MAREA ALTA';
    const [brandLogos, qrBuffer] = await Promise.all([
      fetchTraceReportBrandLogos(),
      input.traceUrl
        ? this.qrService.generatePngForPdfLabel(input.traceUrl, 320)
        : Promise.resolve(null),
    ]);

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 0,
        autoFirstPage: true,
        info: {
          Title: `${L.docTitle} — ${input.lot.lotCode ?? brandName}`,
          Author: brandName,
          Subject: L.docTitle,
        },
      });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c as Buffer));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const watermarkCtx = {
        L,
        brandName,
        logoBuffer: brandLogos.watermark,
        lotCode: input.lot.lotCode,
      };
      let paintingWatermark = false;
      const paintWatermark = () => {
        if (paintingWatermark) return;
        paintingWatermark = true;
        try {
          this.drawPageWatermark(doc, watermarkCtx);
        } finally {
          paintingWatermark = false;
        }
      };
      doc.on('pageAdded', paintWatermark);
      paintWatermark();

      let y = this.drawHeader(doc, {
        L,
        brandName,
        logoBuffer: brandLogos.header,
        productName: input.lot.product.name,
        lotCode: input.lot.lotCode,
      });

      if (input.restaurant) {
        y = this.ensureSpace(doc, y, 72);
        y = this.drawRestaurantBanner(doc, y, L, input.restaurant.name, input.lot.lotCode);
      }

      y = this.ensureSpace(doc, y, 36);
      y = this.drawVerifiedLine(doc, y, L.verified);

      y = this.ensureSpace(doc, y, 100);
      y = this.drawJourney(doc, y, L, input.events.map((e) => e.eventType));

      y = this.ensureSpace(doc, y, 48);
      y = this.drawSectionTitle(doc, y, L.specsTitle);

      const specRows = this.buildSpecRows(input, lang);
      y = this.drawKeyValueGrid(doc, y, specRows);

      const harvestRows = this.buildHarvestRows(input, lang);
      if (harvestRows.length > 0) {
        y = this.ensureSpace(doc, y, 64);
        y = this.drawSectionTitle(doc, y, L.harvestTitle);
        y = this.drawKeyValueGrid(doc, y, harvestRows);
      }

      const participantRows = this.buildParticipantRows(input, lang);
      if (participantRows.length > 0) {
        y = this.ensureSpace(doc, y, 64);
        y = this.drawSectionTitle(doc, y, L.participantsTitle);
        y = this.drawKeyValueGrid(doc, y, participantRows);
      }

      const lotDelivery = this.buildLotDeliveryRows(input, lang);
      if (lotDelivery.title) {
        y = this.ensureSpace(doc, y, 64);
        y = this.drawSectionTitle(doc, y, lotDelivery.title);
        y = this.drawKeyValueGrid(doc, y, lotDelivery.rows);
      }
      const venueDelivery = this.buildVenueDeliveryRows(input, lang);
      if (venueDelivery.title) {
        y = this.ensureSpace(doc, y, 64);
        y = this.drawSectionTitle(doc, y, venueDelivery.title);
        y = this.drawKeyValueGrid(doc, y, venueDelivery.rows);
      }

      y = this.ensureSpace(doc, y, 80);
      y = this.drawSectionTitle(doc, y, L.timelineTitle);
      y = this.drawMuted(doc, y, L.timelineSubtitle);
      y += 10;

      if (input.events.length === 0) {
        y = this.drawMuted(doc, y, L.timelineEmpty);
      } else {
        const sorted = [...input.events].sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
        );
        for (const ev of sorted) {
          y = this.ensureSpace(doc, y, 92);
          y = this.drawTimelineEvent(doc, y, ev, lang);
        }
      }

      this.drawFooter(doc, {
        L,
        brandName,
        generatedAt: input.generatedAt,
        qrBuffer,
      });

      doc.end();
    });
  }

  /** Semi-transparent brand + logo on every page (behind content). */
  private drawPageWatermark(
    doc: PDFKit.PDFDocument,
    ctx: {
      L: ReturnType<typeof traceReportStrings>;
      brandName: string;
      logoBuffer: Buffer | null;
      lotCode: string | null;
    },
  ): void {
    doc.save();
    doc.opacity(0.035);
    doc.fillColor(BRAND);
    doc.font('Helvetica-Bold').fontSize(26);

    const tileStepX = 210;
    const tileStepY = 165;
    /** Keep tiles on-page — PDFKit adds pages if `text()` y exceeds the page (infinite `pageAdded` loop). */
    const maxTileRow = Math.max(0, Math.floor((PAGE_H - 48) / tileStepY));
    const maxTileCol = Math.max(0, Math.ceil(PAGE_W / tileStepX));
    for (let row = 0; row <= maxTileRow; row++) {
      for (let col = 0; col < maxTileCol; col++) {
        const tx = col * tileStepX - 30;
        const ty = row * tileStepY + 20;
        doc.save();
        doc.rotate(-32, { origin: [tx + 80, ty + 20] });
        doc.text(ctx.brandName, tx, ty, { width: 170, align: 'center', lineBreak: false });
        doc.restore();
      }
    }

    const cx = PAGE_W / 2;
    const cy = PAGE_H / 2;
    doc.save();
    doc.rotate(-28, { origin: [cx, cy] });

    if (ctx.logoBuffer) {
      try {
        doc.opacity(0.11);
        doc.image(ctx.logoBuffer, cx - 72, cy - 118, {
          fit: [144, 130],
          align: 'center',
          valign: 'center',
        });
      } catch {
        doc.opacity(0.09);
        doc
          .font('Helvetica-Bold')
          .fontSize(34)
          .fillColor(BRAND)
          .text(ctx.brandName, cx - 150, cy - 20, { width: 300, align: 'center' });
      }
    } else {
      doc.opacity(0.09);
      doc
        .font('Helvetica-Bold')
        .fontSize(34)
        .fillColor(BRAND)
        .text(ctx.brandName, cx - 150, cy - 20, { width: 300, align: 'center' });
    }

    doc.opacity(0.08);
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor(BRAND)
      .text(ctx.L.watermarkOfficial, cx - 150, cy + 22, { width: 300, align: 'center' });

    if (ctx.lotCode) {
      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor(MUTED)
        .text(ctx.lotCode, cx - 150, cy + 40, { width: 300, align: 'center' });
    }

    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(MUTED)
      .text(ctx.L.watermarkAntiFraud, cx - 170, cy + 58, { width: 340, align: 'center' });

    doc.restore();
    doc.opacity(1);
    doc.restore();
  }

  private drawHeader(
    doc: PDFKit.PDFDocument,
    ctx: {
      L: ReturnType<typeof traceReportStrings>;
      brandName: string;
      logoBuffer: Buffer | null;
      productName: string | null;
      lotCode: string | null;
    },
  ): number {
    const bandH = 118;
    doc.rect(0, 0, PAGE_W, bandH).fill(BRAND);

    const logoMaxW = 88;
    const logoMaxH = 78;
    const textX = MARGIN_X + logoMaxW + 14;
    const textW = CONTENT_W - logoMaxW - 14;

    if (ctx.logoBuffer) {
      try {
        doc.image(ctx.logoBuffer, MARGIN_X, 14, {
          fit: [logoMaxW, logoMaxH],
          valign: 'center',
        });
      } catch {
        doc
          .font('Helvetica-Bold')
          .fontSize(14)
          .fillColor(WHITE)
          .text(ctx.brandName, MARGIN_X, 28, { width: logoMaxW });
      }
    } else {
      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor(WHITE)
        .text(ctx.brandName, MARGIN_X, 28, { width: logoMaxW });
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(17)
      .fillColor(WHITE)
      .text(ctx.L.docTitle, textX, 36, { width: textW, align: 'left' });

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#c5cae9')
      .text(ctx.L.tagline, textX, 62, { width: textW });

    let y = bandH + 22;

    if (ctx.productName) {
      doc
        .font('Helvetica-Bold')
        .fontSize(20)
        .fillColor(TEXT)
        .text(ctx.productName, MARGIN_X, y, { width: CONTENT_W });
      y += 26;
      if (ctx.lotCode) {
        doc
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor(BRAND)
          .text(ctx.lotCode, MARGIN_X, y, { width: CONTENT_W });
        y += 20;
      }
    } else if (ctx.lotCode) {
      doc.font('Helvetica-Bold').fontSize(22).fillColor(TEXT).text(ctx.lotCode, MARGIN_X, y);
      y += 32;
    }

    return y + 4;
  }

  private drawRestaurantBanner(
    doc: PDFKit.PDFDocument,
    y: number,
    L: ReturnType<typeof traceReportStrings>,
    name: string,
    lotCode: string | null,
  ): number {
    const boxH = 58;
    doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 6).fill(BRAND_LIGHT);
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(BRAND)
      .text(L.restaurantKicker.toUpperCase(), MARGIN_X + 14, y + 10, { width: CONTENT_W - 28 });
    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(TEXT)
      .text(name, MARGIN_X + 14, y + 24, { width: CONTENT_W - 28 });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(MUTED)
      .text(
        `${L.restaurantLead}${lotCode ? `: ${lotCode}` : ''}`,
        MARGIN_X + 14,
        y + 40,
        { width: CONTENT_W - 28 },
      );
    return y + boxH + 16;
  }

  private drawVerifiedLine(doc: PDFKit.PDFDocument, y: number, text: string): number {
    doc
      .roundedRect(MARGIN_X, y, CONTENT_W, 28, 4)
      .fill('#e8f5e9');
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#2e7d32')
      .text(`✓  ${text}`, MARGIN_X + 12, y + 9, { width: CONTENT_W - 24 });
    return y + 28 + 18;
  }

  private drawJourney(
    doc: PDFKit.PDFDocument,
    y: number,
    L: ReturnType<typeof traceReportStrings>,
    eventTypes: EventType[],
  ): number {
    doc.font('Helvetica-Bold').fontSize(12).fillColor(BRAND).text(L.journeyTitle, MARGIN_X, y);
    y += 16;
    doc.font('Helvetica').fontSize(8.5).fillColor(MUTED).text(L.journeyLead, MARGIN_X, y, {
      width: CONTENT_W,
    });
    y += 22;

    const stages: TraceJourneyStageId[] = ['farm', 'quality', 'process', 'route', 'table'];
    const done = new Set(journeyStagesDone(eventTypes));
    const colW = CONTENT_W / stages.length;
    const trackY = y + 18;

    doc
      .moveTo(MARGIN_X + colW * 0.5, trackY)
      .lineTo(MARGIN_X + CONTENT_W - colW * 0.5, trackY)
      .strokeColor(BORDER)
      .lineWidth(2)
      .stroke();

    stages.forEach((id, i) => {
      const cx = MARGIN_X + colW * i + colW / 2;
      const isDone = done.has(id);
      doc.circle(cx, trackY, 8).fill(isDone ? BRAND : '#eceff1');
      if (isDone) {
        doc
          .font('Helvetica-Bold')
          .fontSize(8)
          .fillColor(WHITE)
          .text('✓', cx - 4, trackY - 5, { width: 8, align: 'center' });
      }
      doc
        .font(isDone ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(7.5)
        .fillColor(isDone ? BRAND : MUTED)
        .text(L.journey[id], MARGIN_X + colW * i, trackY + 14, {
          width: colW,
          align: 'center',
        });
    });

    return trackY + 36;
  }

  private drawSectionTitle(doc: PDFKit.PDFDocument, y: number, title: string): number {
    doc.font('Helvetica-Bold').fontSize(13).fillColor(BRAND).text(title, MARGIN_X, y);
    doc
      .moveTo(MARGIN_X, y + 16)
      .lineTo(MARGIN_X + CONTENT_W, y + 16)
      .strokeColor(BORDER)
      .lineWidth(0.75)
      .stroke();
    return y + 26;
  }

  private drawMuted(doc: PDFKit.PDFDocument, y: number, text: string): number {
    doc.font('Helvetica').fontSize(9).fillColor(MUTED).text(text, MARGIN_X, y, {
      width: CONTENT_W,
    });
    return y + doc.heightOfString(text, { width: CONTENT_W }) + 4;
  }

  private drawKeyValueGrid(
    doc: PDFKit.PDFDocument,
    y: number,
    rows: Array<{ label: string; value: string }>,
  ): number {
    const colGap = 16;
    const colW = (CONTENT_W - colGap) / 2;
    let rowY = y;

    for (let i = 0; i < rows.length; i += 2) {
      const left = rows[i]!;
      const right = rows[i + 1];
      const leftH = this.measureKv(doc, left, colW);
      const rightH = right ? this.measureKv(doc, right, colW) : 0;
      const rowH = Math.max(leftH, rightH, 36);

      rowY = this.ensureSpace(doc, rowY, rowH + 4);
      this.drawKvCell(doc, MARGIN_X, rowY, colW, left);
      if (right) {
        this.drawKvCell(doc, MARGIN_X + colW + colGap, rowY, colW, right);
      }
      rowY += rowH + 6;
    }
    return rowY + 8;
  }

  private measureKv(
    doc: PDFKit.PDFDocument,
    row: { label: string; value: string },
    width: number,
  ): number {
    doc.font('Helvetica').fontSize(8);
    const vh = doc.heightOfString(row.value, { width: width - 16 });
    return 14 + vh + 8;
  }

  private drawKvCell(
    doc: PDFKit.PDFDocument,
    x: number,
    y: number,
    w: number,
    row: { label: string; value: string },
  ): void {
    doc.roundedRect(x, y, w, this.measureKv(doc, row, w), 4).fill('#fafafa');
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(MUTED)
      .text(row.label.toUpperCase(), x + 8, y + 6, { width: w - 16 });
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(TEXT)
      .text(row.value, x + 8, y + 18, { width: w - 16 });
  }

  private drawTimelineEvent(
    doc: PDFKit.PDFDocument,
    y: number,
    ev: TraceReportEvent,
    lang: TraceReportLang,
  ): number {
    const accent = EVENT_ACCENT[ev.eventType] ?? BRAND;
    const dateStr = this.formatDateTime(ev.timestamp, lang);
    const title = eventTypeLabel(lang, ev.eventType);

    doc.circle(MARGIN_X + 6, y + 10, 5).fill(accent);
    doc
      .moveTo(MARGIN_X + 6, y + 16)
      .lineTo(MARGIN_X + 6, y + 80)
      .strokeColor(BORDER)
      .lineWidth(1)
      .stroke();

    const boxX = MARGIN_X + 20;
    const boxW = CONTENT_W - 20;
    let boxH = 52;

    const lines: string[] = [];
    lines.push(`${dateStr}`);
    if (ev.actor?.name) {
      lines.push(`${traceReportStrings(lang).actor}: ${ev.actor.name}`);
    }
    if (ev.location) {
      lines.push(`${traceReportStrings(lang).dtLocation}: ${ev.location}`);
    }
    if (ev.notes?.trim()) {
      lines.push(`${traceReportStrings(lang).notes}: ${ev.notes.trim()}`);
    }
    const metaLine = this.formatMetadata(ev.metadata);
    if (metaLine) {
      lines.push(`${traceReportStrings(lang).metadata}: ${metaLine}`);
    }

    doc.font('Helvetica').fontSize(8.5);
    const body = lines.slice(1).join('\n');
    const bodyH = body ? doc.heightOfString(body, { width: boxW - 20 }) : 0;
    boxH = 28 + bodyH + 12;

    doc.roundedRect(boxX, y, boxW, boxH, 5).fill('#ffffff');
    doc.roundedRect(boxX, y, 4, boxH, 2).fill(accent);

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor(TEXT)
      .text(title, boxX + 14, y + 10, { width: boxW - 24 });
    if (body) {
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor(MUTED)
        .text(body, boxX + 14, y + 26, { width: boxW - 24 });
    }

    return y + boxH + 10;
  }

  private drawFooter(
    doc: PDFKit.PDFDocument,
    ctx: {
      L: ReturnType<typeof traceReportStrings>;
      brandName: string;
      generatedAt: string;
      qrBuffer: Buffer | null;
    },
  ): void {
    const footerY = PAGE_H - MARGIN_BOTTOM;
    doc
      .moveTo(MARGIN_X, footerY - 8)
      .lineTo(PAGE_W - MARGIN_X, footerY - 8)
      .strokeColor(BORDER)
      .lineWidth(0.5)
      .stroke();

    const dateLabel = this.formatDateTime(ctx.generatedAt, 'es');

    if (ctx.qrBuffer) {
      try {
        const qrSize = 52;
        doc.image(ctx.qrBuffer, PAGE_W - MARGIN_X - qrSize, footerY - 4, {
          fit: [qrSize, qrSize],
        });
        doc
          .font('Helvetica')
          .fontSize(7)
          .fillColor(MUTED)
          .text(ctx.L.scanQr, PAGE_W - MARGIN_X - qrSize - 4, footerY + qrSize - 2, {
            width: qrSize + 8,
            align: 'center',
          });
      } catch {
        /* ignore */
      }
    }

    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        `${ctx.L.footerGenerated} ${dateLabel} · ${ctx.L.footerVerified} ${ctx.brandName} · ${ctx.L.footerSystem}`,
        MARGIN_X,
        footerY,
        { width: CONTENT_W - 70 },
      );
  }

  private ensureSpace(doc: PDFKit.PDFDocument, y: number, needed: number): number {
    if (y + needed <= PAGE_H - MARGIN_BOTTOM - 24) return y;
    doc.addPage();
    return MARGIN_TOP;
  }

  private formatDateTime(iso: string, lang: TraceReportLang): string {
    const locale = lang === 'en' ? 'en-US' : 'es-EC';
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  private formatMetadata(meta: Record<string, unknown> | null): string | null {
    if (!meta || typeof meta !== 'object') return null;
    const qty = meta['quantity'];
    const unit = meta['unit'];
    if (qty == null || qty === '' || unit == null || unit === '') return null;
    const channel = meta['channel'];
    const base = `${qty} ${unit}`;
    return channel ? `${base} · ${channel}` : base;
  }

  private buildSpecRows(
    input: TraceReportPdfInput,
    lang: TraceReportLang,
  ): Array<{ label: string; value: string }> {
    const L = traceReportStrings(lang);
    const lot = input.lot;
    const rows: Array<{ label: string; value: string }> = [];

    const push = (label: string, value: string | null | undefined) => {
      if (value != null && String(value).trim() !== '') {
        rows.push({ label, value: String(value) });
      }
    };

    push(L.dtLotCode, lot.lotCode);
    push(L.sku, lot.product.sku);
    if (lot.product.name) {
      rows.unshift({ label: L.product, value: lot.product.name });
    }
    push(L.dtPresentation, presentationLabel(lang, lot.presentation));
    push(L.dtPackaging, packagingLabel(lang, lot.packaging));
    const size = sizeGradeLabel(lot.sizeClassification);
    if (size) push(L.dtSizeGrade, `${size} ${L.unitsPerLb}`);
    if (lot.colorSalmoFan) push(L.salmoFan, lot.colorSalmoFan);
    push(L.dtTexture, lot.texture);
    if (lot.weightKg != null) push(L.dtWeightUnit, `${lot.weightKg} ${L.kg}`);
    if (lot.lotSizeLbs != null) push(L.dtLotSize, `${lot.lotSizeLbs} ${L.lbs}`);
    if (lot.certifications?.length) {
      push(L.dtCertifications, lot.certifications.join(' · '));
    }
    return rows;
  }

  private buildHarvestRows(
    input: TraceReportPdfInput,
    lang: TraceReportLang,
  ): Array<{ label: string; value: string }> {
    const L = traceReportStrings(lang);
    const lot = input.lot;
    const rows: Array<{ label: string; value: string }> = [];
    const push = (label: string, value: string | null | undefined) => {
      if (value != null && String(value).trim() !== '') rows.push({ label, value: String(value) });
    };

    if (lot.harvestDate) {
      push(L.dtHarvestDate, this.formatDateTime(lot.harvestDate, lang).split(',')[0] ?? lot.harvestDate);
    }
    if (lot.poolNumber != null) push(L.dtPool, `#${lot.poolNumber}`);
    if (lot.harvestWeightGrams != null) push(L.dtIndivWeight, `${lot.harvestWeightGrams} ${L.g}`);
    push(L.dtFarm, lot.origin.farm.name);
    push(L.dtLocation, lot.origin.farm.location);
    return rows;
  }

  private buildParticipantRows(
    input: TraceReportPdfInput,
    lang: TraceReportLang,
  ): Array<{ label: string; value: string }> {
    const L = traceReportStrings(lang);
    const { origin } = input.lot;
    const rows: Array<{ label: string; value: string }> = [];

    const addRole = (roleLabel: string, name: string | null, location: string | null) => {
      if (!name?.trim()) return;
      const value = location?.trim() ? `${name} — ${location}` : name;
      rows.push({ label: roleLabel, value });
    };

    addRole(L.roles.lab, origin.lab.name, origin.lab.location);
    addRole(L.roles.maturation, origin.maturation.name, origin.maturation.location);
    addRole(L.roles.coPacker, origin.coPacker.name, origin.coPacker.location);
    return rows;
  }

  private buildLotDeliveryRows(
    input: TraceReportPdfInput,
    lang: TraceReportLang,
  ): { title: string | null; rows: Array<{ label: string; value: string }> } {
    const L = traceReportStrings(lang);
    const totals = input.lot.deliveryTotals;
    if (!totals) return { title: null, rows: [] };
    const boxesLabel = lang === 'en' ? 'boxes' : 'cajas';
    return {
      title: L.deliveryRollupTitle,
      rows: [
        { label: L.dtInitialLotWeight, value: `${totals.initialWeightKg} ${L.kg}` },
        {
          label: L.dtDeliveredTotal,
          value: `${totals.deliveredWeightKg} ${L.kg} · ${totals.deliveredBoxUnits} ${boxesLabel}`,
        },
        {
          label: L.dtRemainingTotal,
          value: `${totals.remainingWeightKg} ${L.kg} · ${totals.remainingBoxes} ${boxesLabel}`,
        },
      ],
    };
  }

  private buildVenueDeliveryRows(
    input: TraceReportPdfInput,
    lang: TraceReportLang,
  ): { title: string | null; rows: Array<{ label: string; value: string }> } {
    const L = traceReportStrings(lang);
    const venue = input.lot.venueDeliveryTotals;
    if (!venue) return { title: null, rows: [] };
    return {
      title: L.venueDeliveryTitle,
      rows: [
        { label: L.dtVenueDeliveredKg, value: `${venue.deliveredWeightKg} ${L.kg}` },
        { label: L.dtVenueBoxEquiv, value: String(venue.deliveredBoxUnits) },
      ],
    };
  }
}