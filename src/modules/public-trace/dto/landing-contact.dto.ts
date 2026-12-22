import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const LANDING_CONTACT_INTERESTS = ['retail', 'restaurant', 'wholesale'] as const;
export type LandingContactInterest = (typeof LANDING_CONTACT_INTERESTS)[number];

export class LandingContactDto {
  @ApiProperty({ example: 'María Pérez' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 'maria@ejemplo.com' })
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: '+593991234567' })
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  phone: string;

  @ApiPropertyOptional({ example: 'Me interesa surtido para mi restaurante en Guayaquil.' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiProperty({ example: 'restaurant', enum: LANDING_CONTACT_INTERESTS })
  @IsIn([...LANDING_CONTACT_INTERESTS])
  interest: LandingContactInterest;

  /** Honeypot — must stay empty; bots that fill it are silently ignored. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}