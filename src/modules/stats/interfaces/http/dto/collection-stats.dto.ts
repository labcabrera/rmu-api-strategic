import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';

@ApiSchema({ description: 'Number of entities created in a month.' })
export class MonthCountDto {
  @ApiProperty({ description: 'Month, YYYY-MM in UTC', examples: ['2026-10'] })
  month: string;

  @ApiProperty({ description: 'Documents created that month', examples: [3] })
  count: number;
}

@ApiSchema({ description: 'Total and monthly counts of one kind of entity.' })
export class CollectionStatsDto {
  @ApiProperty({ description: 'Documents in the collection', examples: [12] })
  total: number;

  @ApiPropertyOptional({ description: 'Documents by status', type: 'object', additionalProperties: { type: 'number' } })
  byStatus?: Record<string, number>;

  @ApiProperty({ description: 'Creations of the last 12 months, oldest first', type: [MonthCountDto] })
  createdByMonth: MonthCountDto[];
}
