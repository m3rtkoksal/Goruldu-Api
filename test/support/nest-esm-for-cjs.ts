import { jest } from '@jest/globals';
import * as nestCommon from '@nestjs/common';
import * as nestCore from '@nestjs/core';

/*
 * @nestjs/throttler ships CommonJS that require()s @nestjs/common and
 * @nestjs/core, which are ESM-only since Nest 12. Node >= 22.12 can require()
 * ES modules, but Jest's own module loader can only do that on Node >= 24.9.
 * Until then, hand the already loaded ES modules to require() calls made from
 * CommonJS packages. ESM imports are not affected by jest.mock().
 */
jest.mock('@nestjs/common', () => nestCommon);
jest.mock('@nestjs/core', () => nestCore);
