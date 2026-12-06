import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class InjuryRollDto {
  @ApiProperty({ description: 'Unmodified open-ended roll', examples: [84] })
  @IsInt()
  roll: number;
}
