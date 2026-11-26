import { createHash, timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { readString } from '../config/env.js';

export const APP_KEY_HEADER = 'x-app-key';

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

@Injectable()
export class AppKeyGuard implements CanActivate {
  private readonly expectedDigest: Buffer | undefined;

  constructor(config: ConfigService) {
    const appKey = readString(config.get<string>('APP_KEY'));
    this.expectedDigest = appKey === undefined ? undefined : digest(appKey);
  }

  canActivate(context: ExecutionContext): boolean {
    if (this.expectedDigest === undefined) {
      return true;
    }
    const provided = context
      .switchToHttp()
      .getRequest<Request>()
      .header(APP_KEY_HEADER);

    // Comparing digests keeps the comparison constant-time for any key length.
    if (
      provided === undefined ||
      !timingSafeEqual(digest(provided), this.expectedDigest)
    ) {
      throw new UnauthorizedException('Invalid or missing app key');
    }
    return true;
  }
}
