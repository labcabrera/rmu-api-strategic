import { ApiProperty } from '@nestjs/swagger';
import { KeyValue } from '../../../domain/entities/key-value.js';

export class KeyValueDto {
  @ApiProperty({ description: 'Key code', examples: ['foo'] })
  key: string;

  @ApiProperty({ description: 'Value', examples: [0] })
  value: number;

  static fromEntity(entity: KeyValue): KeyValueDto {
    const dto = new KeyValueDto();
    dto.key = entity.key;
    dto.value = entity.value;
    return dto;
  }
}
