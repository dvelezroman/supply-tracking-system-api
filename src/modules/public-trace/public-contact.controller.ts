import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipEnvelope } from '../../common/decorators/skip-envelope.decorator';
import { LandingContactDto } from './dto/landing-contact.dto';
import { LandingContactService } from './landing-contact.service';

@ApiTags('public')
@SkipEnvelope()
@Controller('public/contact')
export class PublicContactController {
  constructor(private readonly landingContact: LandingContactService) {}

  @Post('landing')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Landing contact form — no auth',
    description: 'Sends a lead email to CONTACT_EMAIL when SMTP is configured.',
  })
  @ApiResponse({ status: 200, description: 'Accepted' })
  @ApiResponse({ status: 503, description: 'Mail not configured' })
  submitLanding(@Body() dto: LandingContactDto) {
    return this.landingContact.submit(dto);
  }
}