import { Controller, Post } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import {
  ApiCreated,
  CreatedLocationInterceptor,
  relativeReference,
} from '../../../../src/modules/shared/interfaces/http/created-location.js';

class ResultDto {
  id: string;
  entryId?: string;
}

@Controller('v1/items')
class ItemsController {
  @Post()
  @ApiCreated(ResultDto)
  create() {}

  @Post(':id/sale')
  @ApiCreated(ResultDto, 'Sold', c => (c.body.entryId ? `item-ledger?q=id==${c.body.entryId}` : undefined))
  sell() {}

  @Post(':id/skills')
  @ApiCreated(ResultDto, 'Added', c => `items/${c.params.id}/skills/${String(c.input.skillId)}/${c.userId ?? ''}`)
  add() {}
}

async function locationOf(handler: keyof ItemsController, path: string, body: unknown, request: object = {}): Promise<string | undefined> {
  const setHeader = vi.fn();
  const context = {
    getClass: () => ItemsController,
    getHandler: () => Object.getOwnPropertyDescriptor(ItemsController.prototype, handler)?.value as unknown,
    switchToHttp: () => ({ getRequest: () => ({ path, params: {}, ...request }), getResponse: () => ({ setHeader }) }),
  } as unknown as ExecutionContext;
  await lastValueFrom(new CreatedLocationInterceptor().intercept(context, { handle: () => of(body) }));
  return setHeader.mock.calls[0]?.[1] as string | undefined;
}

describe('relativeReference', () => {
  it('goes from a collection to one of its entities', () => {
    expect(relativeReference('/v1/items', '/v1/items/abc')).toBe('items/abc');
  });

  it('goes up from an action of an entity to another collection', () => {
    expect(relativeReference('/v1/items/abc/sale', '/v1/item-ledger?q=id==e1')).toBe('../../item-ledger?q=id==e1');
  });

  it('resolves to the target whatever prefix the gateway adds', () => {
    for (const [from, to] of [
      ['/v1/items', '/v1/items/abc'],
      ['/v1/items/abc/sale', '/v1/item-ledger'],
      ['/v1/items/magic', '/v1/items/abc'],
    ]) {
      const resolved = new URL(relativeReference(from, to), `http://localhost/api/strategic${from}`);
      expect(resolved.pathname).toBe(`/api/strategic${to}`);
    }
  });
});

describe('CreatedLocationInterceptor', () => {
  it('sends the collection of the controller and the id of the response without a locator', async () => {
    expect(await locationOf('create', '/v1/items', { id: 'abc' })).toBe('items/abc');
    expect(await locationOf('create', '/v1/items/magic', { id: 'a/b' })).toBe('a%2Fb');
  });

  it('sends nothing when the response has no id', async () => {
    expect(await locationOf('create', '/v1/items', {})).toBeUndefined();
    expect(await locationOf('create', '/v1/items', undefined)).toBeUndefined();
  });

  it('sends what the locator gives, from the response and the request', async () => {
    expect(await locationOf('sell', '/v1/items/abc/sale', { id: 'abc', entryId: 'e1' })).toBe('../../item-ledger?q=id==e1');
    expect(
      await locationOf(
        'add',
        '/v1/items/abc/skills',
        { id: 'abc' },
        { params: { id: 'abc' }, body: { skillId: 's1' }, user: { id: 'u1' } },
      ),
    ).toBe('skills/s1/u1');
  });

  it('sends nothing when the locator gives nothing', async () => {
    expect(await locationOf('sell', '/v1/items/abc/sale', { id: 'abc' })).toBeUndefined();
  });
});
