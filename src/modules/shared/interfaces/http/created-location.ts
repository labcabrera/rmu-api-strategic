import {
  applyDecorators,
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  SetMetadata,
  type Type,
  UseInterceptors,
} from '@nestjs/common';
import { PATH_METADATA } from '@nestjs/common/constants.js';
import { ApiCreatedResponse } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { type Observable, tap } from 'rxjs';

const CREATED_LOCATOR = Symbol('created-locator');

/** What a locator works with: the response, and the path parameters, body and user of the request. */
export interface CreatedContext<T> {
  body: T;
  params: Record<string, string>;
  input: Record<string, unknown>;
  userId: string | undefined;
}

/** The address of what a request created, as a path under the version of the API (`items/abc`); nothing when it has none. */
export type CreatedLocator<T> = (created: CreatedContext<T>) => string | undefined;

/**
 * The reference that takes from the path of a request to another path of the API, as RFC 3986 resolves it:
 * from `/v1/factions` to `/v1/factions/abc` it is `factions/abc`. The gateway serves the API under a prefix it strips,
 * so a path starting with `/` would point outside the API.
 */
export function relativeReference(from: string, to: string): string {
  const base = from.split('/').slice(0, -1);
  const target = to.split('/');
  let common = 0;
  while (common < base.length && common < target.length - 1 && base[common] === target[common]) common++;
  return [...base.slice(common).map(() => '..'), ...target.slice(common)].join('/');
}

/**
 * Sends `Location` with the address of what a request has created: the one its locator gives or, without a locator,
 * the collection of its controller and the id of the response.
 */
@Injectable()
export class CreatedLocationInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      tap(body => {
        const http = context.switchToHttp();
        const request = http.getRequest<Request>();
        const collection = String(Reflect.getMetadata(PATH_METADATA, context.getClass()) ?? '').replace(/^\/|\/$/g, '');
        const [version, ...rest] = collection.split('/');
        const locator = Reflect.getMetadata(CREATED_LOCATOR, context.getHandler()) as CreatedLocator<unknown> | undefined;
        let path: string | undefined;
        if (locator) {
          path = locator({
            body,
            params: request.params as Record<string, string>,
            input: (request.body ?? {}) as Record<string, unknown>,
            userId: (request as { user?: { id?: string } }).user?.id,
          });
        } else {
          const id = (body as { id?: unknown } | undefined)?.id;
          if (typeof id === 'string' && id !== '') path = [...rest, encodeURIComponent(id)].join('/');
        }
        if (!path) return;
        http.getResponse<Response>().setHeader('Location', relativeReference(request.path, `/${version}/${path}`));
      }),
    );
  }
}

/** Documents the 201 of an endpoint that creates something and sends its `Location`. */
export function ApiCreated<T>(type: Type<T>, description = 'Created', locator?: CreatedLocator<T>) {
  return applyDecorators(
    ApiCreatedResponse({
      type,
      description,
      headers: {
        Location: {
          description: 'Address of what was created, as a reference relative to the address of the request',
          schema: { type: 'string', examples: ['factions/7f3c2a9e-5b1d-4c8a-9e2f-1a6b3d4c5e7f'] },
        },
      },
    }),
    ...(locator ? [SetMetadata(CREATED_LOCATOR, locator)] : []),
    UseInterceptors(CreatedLocationInterceptor),
  );
}
