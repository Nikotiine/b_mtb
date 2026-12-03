import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

function parseBracketQuery(
  query: Record<string, unknown>,
  rootKey: string,
): Record<string, unknown> | undefined {
  // Cas 1 : déjà parsé sous forme d'objet (ex. { filters: { limit: '10', offset: '0' } })
  const direct = query[rootKey];
  if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
    return direct as Record<string, unknown>;
  }

  // Cas 2 : clés plates du type "filters[limit]" ou "filters[nested][key]"
  const result: Record<string, unknown> = {};
  const prefix = `${rootKey}[`;

  for (const [rawKey, value] of Object.entries(query)) {
    if (!rawKey.startsWith(prefix)) continue;

    // Extrait ["limit"] ou ["nested", "key"]
    const parts = rawKey
      .slice(rootKey.length)
      .match(/\[([^\]]+)\]/g)
      ?.map((match) => match.slice(1, -1));

    if (!parts || parts.length === 0) continue;

    let current: Record<string, unknown> = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current[part] || typeof current[part] !== 'object') {
        current[part] = {};
      }
      current = current[part] as Record<string, unknown>;
    }

    current[parts[parts.length - 1]] = value;
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

export const ReqQueryFilter = createParamDecorator(
  (property: string = 'filters', ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const query = (req.query ?? {}) as Record<string, unknown>;

    return parseBracketQuery(query, property);
  },
);
