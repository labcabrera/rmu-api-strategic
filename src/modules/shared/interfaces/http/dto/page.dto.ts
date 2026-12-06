import { ApiProperty, ApiSchema } from '@nestjs/swagger';

@ApiSchema({ description: 'Position of a page and totals of the search.' })
export class PaginationDto {
  @ApiProperty({
    description: 'Current page number',
    examples: [0],
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    examples: [10],
  })
  size: number;

  @ApiProperty({
    description: 'Total number of elements',
    examples: [42],
  })
  totalElements: number;

  @ApiProperty({
    description: 'Total number of pages',
    examples: [5],
  })
  totalPages: number;
}
