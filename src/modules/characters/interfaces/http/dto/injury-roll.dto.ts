import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

@ApiSchema({ description: 'A roll about an injury.' })
export class InjuryRollDto {
  @ApiProperty({ description: 'Unmodified open-ended roll', examples: [84] })
  @IsInt()
  roll: number;
}
