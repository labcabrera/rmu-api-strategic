import { ApiProperty } from '@nestjs/swagger';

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
