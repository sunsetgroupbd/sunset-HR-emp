import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class CsrfOriginMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Non-mutating methods pass through
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }

    const origin = req.headers.origin;
    const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:3000';

    // If origin header is sent, verify it matches ALLOWED_ORIGIN (or local dev origins)
    if (origin) {
      const isAllowed =
        origin === allowedOrigin ||
        (process.env.NODE_ENV !== 'production' &&
          (origin.includes('localhost') || origin.includes('127.0.0.1')));

      if (!isAllowed) {
        throw new ForbiddenException(`Cross-site request blocked: Origin '${origin}' is not permitted`);
      }
    }

    next();
  }
}
