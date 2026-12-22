import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsOptional,
  IsObject,
  IsNumber,
  Min,
  Max,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { ActorType } from '@prisma/client';

@ValidatorConstraint({ name: 'actorGeoPair', async: false })
class ActorGeoPairConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments): boolean {
    const o = args.object as { latitude?: number | null; longitude?: number | null };
    const hasLat = o.latitude != null && !Number.isNaN(Number(o.latitude));
    const hasLon = o.longitude != null && !Number.isNaN(Number(o.longitude));
    if (!hasLat && !hasLon) return true;
    return hasLat && hasLon;
  }

  defaultMessage(): string {
    return 'latitude and longitude must both be set or both omitted';
  }
}

export class CreateActorDto {
  @ApiProperty({ example: 'Fresh Farms Co.' })
  @IsString()
  name: string;

  @ApiProperty({ enum: ActorType, example: ActorType.SUPPLIER })
  @IsEnum(ActorType)
  type: ActorType;

  @ApiPropertyOptional({ example: 'California, USA' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: -3.741, description: 'WGS84 latitude (map pin)' })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  @Validate(ActorGeoPairConstraint)
  latitude?: number;

  @ApiPropertyOptional({ example: -79.804, description: 'WGS84 longitude (map pin)' })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({ example: 'contact@freshfarms.com' })
  @IsOptional()
  @IsString()
  contact?: string;

  @ApiPropertyOptional({ example: { licenseNumber: 'CA-1234' } })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
