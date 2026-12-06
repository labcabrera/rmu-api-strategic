import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { NamedEntity } from '../../../domain/entities/named-entity.js';

@ApiSchema({ description: 'Reference to another entity by identifier and name.' })
export class NamedEntityDto {
  @ApiProperty({ description: 'Entity identifier', minimum: 0, examples: ['foo-entity-001'], type: String })
  id: string;

  @ApiProperty({ description: 'Name', examples: ['Foo name'], type: String })
  name: string;

  static fromEntity(entity: NamedEntity): NamedEntityDto {
    return {
      id: entity.id,
      name: entity.name,
    };
  }

  static toEntity(dto: NamedEntityDto | undefined): NamedEntity | undefined {
    if (!dto) return undefined;
    return new NamedEntity(dto.id, dto.name);
  }
}
