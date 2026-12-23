import { Injectable } from '@nestjs/common';
import { APP_VERSION } from './utils/app-version.js';

@Injectable()
export class AppService {
  getVersion(): string {
    return `${APP_VERSION}`;
  }
}
