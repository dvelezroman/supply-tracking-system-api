import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service';
import { LandingContactDto } from './dto/landing-contact.dto';

@Injectable()
export class LandingContactService {
  constructor(
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async submit(dto: LandingContactDto): Promise<{ ok: true }> {
    if (dto.website?.trim()) {
      return { ok: true };
    }

    const to =
      this.config.get<string>('contactEmail')?.trim() ||
      this.config.get<string>('smtp.from')?.trim();
    if (!to?.includes('@')) {
      throw new ServiceUnavailableException('Contact delivery is not configured');
    }

    if (!this.mail.isConfigured()) {
      throw new ServiceUnavailableException('Contact delivery is not configured');
    }

    await this.mail.sendLandingContactLead({
      to,
      name: dto.name.trim(),
      email: dto.email.trim(),
      phone: dto.phone.trim(),
      interest: dto.interest,
      message: dto.message?.trim() || '',
    });

    return { ok: true };
  }
}