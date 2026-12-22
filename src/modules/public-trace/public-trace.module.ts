import { Module } from '@nestjs/common';
import { PublicTraceController } from './public-trace.controller';
import { PublicBrandingController } from './public-branding.controller';
import { PublicContactController } from './public-contact.controller';
import { PublicTraceService } from './public-trace.service';
import { LandingContactService } from './landing-contact.service';
import { LotsModule } from '../lots/lots.module';
import { QrService } from '../../common/services/qr.service';
import { PdfService } from '../../common/services/pdf.service';
import { TraceReportPdfService } from '../../common/services/trace-report-pdf.service';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [LotsModule, MailModule],
  controllers: [PublicTraceController, PublicBrandingController, PublicContactController],
  providers: [
    PublicTraceService,
    LandingContactService,
    QrService,
    PdfService,
    TraceReportPdfService,
  ],
})
export class PublicTraceModule {}
