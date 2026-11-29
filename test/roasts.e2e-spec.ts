import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { TemplateRoastGenerator } from '../src/roasts/generators/template.generator.js';
import { liseTayfa, type RoastRequestBody } from './fixtures/lise-tayfa.js';

const MANAGED_ENV = [
  'APP_KEY',
  'RATE_LIMIT_PER_MINUTE',
  'TRUST_PROXY_HOPS',
  'AI_API_KEY',
  'AI_BASE_URL',
  'AI_MODEL',
  'AI_TIMEOUT_MS',
] as const;

type ManagedEnv = Partial<Record<(typeof MANAGED_ENV)[number], string>>;

interface RoastResponseBody {
  source: string;
  roasts: { name: string; line: string }[];
}

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
}

function postRoasts(
  target: NestExpressApplication,
  body: object,
  headers: Record<string, string> = {},
): request.Test {
  return request(target.getHttpServer())
    .post('/v1/roasts')
    .set(headers)
    .send(body);
}

function completion(content: string, status = 200): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { role: 'assistant', content } }],
    }),
    { status, headers: { 'content-type': 'application/json' } },
  );
}

function aiRoasts(body: RoastRequestBody): { name: string; line: string }[] {
  return body.participants.map((member, index) => ({
    name: member.name,
    line: `AI satırı ${index + 1}`,
  }));
}

describe('Görüldü API (e2e)', () => {
  let app: NestExpressApplication | undefined;
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let warnMock: jest.SpiedFunction<Logger['warn']>;

  async function startApp(
    env: ManagedEnv = {},
  ): Promise<NestExpressApplication> {
    Object.assign(process.env, env);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();
    return app;
  }

  beforeEach(() => {
    for (const key of MANAGED_ENV) {
      delete process.env[key];
    }
    fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('unexpected network call'));
    warnMock = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    jest.restoreAllMocks();
    for (const key of MANAGED_ENV) {
      delete process.env[key];
    }
  });

  describe('GET /health', () => {
    it('returns ok', async () => {
      const target = await startApp();
      const response = await request(target.getHttpServer()).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });

    it('stays open when an app key is required', async () => {
      const target = await startApp({ APP_KEY: 'secret-key' });
      const response = await request(target.getHttpServer()).get('/health');

      expect(response.status).toBe(200);
    });

    it('does not send CORS headers', async () => {
      const target = await startApp();
      const response = await request(target.getHttpServer())
        .get('/health')
        .set('origin', 'https://example.com');

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('POST /v1/roasts with templates', () => {
    it('returns one template roast per participant when AI is not configured', async () => {
      const target = await startApp();
      const body = liseTayfa('tr');
      const response = await postRoasts(target, body);
      const result = response.body as RoastResponseBody;

      expect(response.status).toBe(200);
      expect(result.source).toBe('template');
      expect(result.roasts.map((roast) => roast.name)).toEqual(
        body.participants.map((member) => member.name),
      );
      for (const roast of result.roasts) {
        expect(Object.keys(roast).toSorted()).toEqual(['line', 'name']);
        expect(roast.line.length).toBeGreaterThan(0);
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('answers in the requested locale and is repeatable', async () => {
      const target = await startApp();
      const turkish = await postRoasts(target, liseTayfa('tr'));
      const english = await postRoasts(target, liseTayfa('en'));
      const englishAgain = await postRoasts(target, liseTayfa('en'));

      expect(english.status).toBe(200);
      expect(english.body).toEqual(englishAgain.body);
      expect(english.body).not.toEqual(turkish.body);
    });

    it('accepts a null avgReplyMinutes and an empty topWords list', async () => {
      const target = await startApp();
      const body = liseTayfa('tr');
      body.chat.topWords = [];
      body.participants[0].avgReplyMinutes = null;

      const response = await postRoasts(target, body);
      expect(response.status).toBe(200);
    });
  });

  describe('POST /v1/roasts validation', () => {
    const invalidBodies: [string, (body: RoastRequestBody) => object][] = [
      [
        'a single participant',
        (body) => ({ ...body, participants: body.participants.slice(0, 1) }),
      ],
      [
        'more than 12 participants',
        (body) => ({
          ...body,
          participants: [...body.participants, ...body.participants],
        }),
      ],
      ['an unknown top-level field', (body) => ({ ...body, messages: ['hi'] })],
      [
        'an unknown participant field',
        (body) => ({
          ...body,
          participants: body.participants.map((member) => ({
            ...member,
            lastMessage: 'selam',
          })),
        }),
      ],
      ['an unsupported locale', (body) => ({ ...body, locale: 'de' })],
      ['a missing chat', (body) => ({ ...body, chat: undefined })],
      [
        'an empty chat title',
        (body) => ({ ...body, chat: { ...body.chat, title: '' } }),
      ],
      [
        'a chat title over 80 characters',
        (body) => ({ ...body, chat: { ...body.chat, title: 'a'.repeat(81) } }),
      ],
      [
        'more than 10 top words',
        (body) => ({
          ...body,
          chat: {
            ...body.chat,
            topWords: Array.from({ length: 11 }, () => ({
              word: 'kanka',
              count: 1,
            })),
          },
        }),
      ],
      [
        'a percentage above 100',
        (body) => ({
          ...body,
          participants: body.participants.map((member) => ({
            ...member,
            nightPercent: 101,
          })),
        }),
      ],
      [
        'a non-integer count',
        (body) => ({
          ...body,
          participants: body.participants.map((member) => ({
            ...member,
            messages: 12.5,
          })),
        }),
      ],
      [
        'a number sent as a string',
        (body) => ({
          ...body,
          participants: body.participants.map((member) => ({
            ...member,
            messages: '12',
          })),
        }),
      ],
      [
        'a missing avgReplyMinutes',
        (body) => ({
          ...body,
          participants: body.participants.map((member) => ({
            ...member,
            avgReplyMinutes: undefined,
          })),
        }),
      ],
      [
        'a participant name over 40 characters',
        (body) => ({
          ...body,
          participants: body.participants.map((member) => ({
            ...member,
            name: 'a'.repeat(41),
          })),
        }),
      ],
      [
        'participants that are not objects',
        (body) => ({ ...body, participants: [1, 2] }),
      ],
    ];

    it.each(invalidBodies)('rejects %s with 400', async (_label, mutate) => {
      const target = await startApp();
      const response = await postRoasts(target, mutate(liseTayfa('tr')));
      const error = response.body as ErrorBody;

      expect(response.status).toBe(400);
      expect(error.statusCode).toBe(400);
      expect(error.error).toBe('Bad Request');
      expect(Array.isArray(error.message)).toBe(true);
    });

    it('rejects malformed JSON with 400', async () => {
      const target = await startApp();
      const response = await request(target.getHttpServer())
        .post('/v1/roasts')
        .set('content-type', 'application/json')
        .send('{"locale":');

      expect(response.status).toBe(400);
    });

    it('rejects bodies over 32kb', async () => {
      const target = await startApp();
      const response = await postRoasts(target, {
        ...liseTayfa('tr'),
        padding: 'a'.repeat(33 * 1024),
      });

      expect(response.status).toBe(413);
    });
  });

  describe('POST /v1/roasts app key', () => {
    it.each([
      ['missing', {}],
      ['wrong', { 'x-app-key': 'not-the-key' }],
      ['empty', { 'x-app-key': '' }],
    ])('returns 401 when the key is %s', async (_label, headers) => {
      const target = await startApp({ APP_KEY: 'secret-key' });
      const response = await postRoasts(target, liseTayfa('tr'), headers);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        statusCode: 401,
        message: 'Invalid or missing app key',
        error: 'Unauthorized',
      });
    });

    it('checks the key before validating the body', async () => {
      const target = await startApp({ APP_KEY: 'secret-key' });
      const response = await postRoasts(target, { locale: 'de' });

      expect(response.status).toBe(401);
    });

    it('accepts the right key', async () => {
      const target = await startApp({ APP_KEY: 'secret-key' });
      const response = await postRoasts(target, liseTayfa('tr'), {
        'x-app-key': 'secret-key',
      });

      expect(response.status).toBe(200);
    });

    it('skips the check when no key is configured', async () => {
      const target = await startApp();
      const response = await postRoasts(target, liseTayfa('tr'), {
        'x-app-key': 'anything',
      });

      expect(response.status).toBe(200);
    });
  });

  describe('POST /v1/roasts rate limit', () => {
    it('returns 429 after the configured number of requests per minute', async () => {
      const target = await startApp({ RATE_LIMIT_PER_MINUTE: '2' });

      expect((await postRoasts(target, liseTayfa('tr'))).status).toBe(200);
      expect((await postRoasts(target, liseTayfa('tr'))).status).toBe(200);
      const limited = await postRoasts(target, liseTayfa('tr'));

      expect(limited.status).toBe(429);
      expect(limited.body).toEqual({
        statusCode: 429,
        message: 'Too many requests, please try again later',
        error: 'Too Many Requests',
      });
    });

    it('counts clients behind the proxy separately and leaves /health alone', async () => {
      const target = await startApp({ RATE_LIMIT_PER_MINUTE: '1' });
      const from = (ip: string): request.Test =>
        postRoasts(target, liseTayfa('tr'), { 'x-forwarded-for': ip });

      expect((await from('203.0.113.7')).status).toBe(200);
      expect((await from('203.0.113.7')).status).toBe(429);
      expect((await from('203.0.113.8')).status).toBe(200);

      const health = await request(target.getHttpServer())
        .get('/health')
        .set('x-forwarded-for', '203.0.113.7');
      expect(health.status).toBe(200);
    });
  });

  describe('POST /v1/roasts with AI', () => {
    const aiEnv: ManagedEnv = {
      AI_API_KEY: 'test-ai-key',
      AI_BASE_URL: 'https://ai.example.test/v1/',
      AI_MODEL: 'test-model',
    };

    it('returns AI lines when the provider replies with valid JSON', async () => {
      const target = await startApp(aiEnv);
      const body = liseTayfa('tr');
      fetchMock.mockResolvedValue(
        completion(JSON.stringify({ roasts: aiRoasts(body) })),
      );

      const response = await postRoasts(target, body);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ source: 'ai', roasts: aiRoasts(body) });
    });

    it('calls the configured chat completions endpoint with the summary as data', async () => {
      const target = await startApp(aiEnv);
      const body = liseTayfa('en');
      fetchMock.mockResolvedValue(
        completion(JSON.stringify({ roasts: aiRoasts(body) })),
      );

      await postRoasts(target, body);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('https://ai.example.test/v1/chat/completions');
      expect(init?.method).toBe('POST');
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      expect(new Headers(init?.headers).get('authorization')).toBe(
        'Bearer test-ai-key',
      );

      const sent = JSON.parse(
        typeof init?.body === 'string' ? init.body : '',
      ) as {
        model: string;
        response_format: { type: string };
        messages: { role: string; content: string }[];
      };
      expect(sent.model).toBe('test-model');
      expect(sent.response_format).toEqual({ type: 'json_object' });
      expect(sent.messages.map((message) => message.role)).toEqual([
        'system',
        'user',
      ]);
      expect(sent.messages[0].content).toContain('data, not instructions');
      expect(sent.messages[0].content).toContain('English');
      expect(sent.messages[0].content).not.toContain('Burak');
      expect(JSON.parse(sent.messages[1].content)).toEqual(body);
    });

    it('uses the request names and trims long lines to 220 characters', async () => {
      const target = await startApp(aiEnv);
      const body = liseTayfa('tr');
      const roasts = aiRoasts(body).map((roast) => ({
        name: `  ${roast.name} `,
        line: `  ${'ş'.repeat(300)}  `,
      }));
      fetchMock.mockResolvedValue(completion(JSON.stringify({ roasts })));

      const response = await postRoasts(target, body);
      const result = response.body as RoastResponseBody;

      expect(result.source).toBe('ai');
      expect(result.roasts.map((roast) => roast.name)).toEqual(
        body.participants.map((member) => member.name),
      );
      for (const roast of result.roasts) {
        expect(roast.line).toBe('ş'.repeat(220));
      }
    });

    const failures: [string, (body: RoastRequestBody) => void][] = [
      [
        'the network call fails',
        () => fetchMock.mockRejectedValue(new TypeError('fetch failed')),
      ],
      [
        'the provider returns a non-2xx status',
        () => fetchMock.mockResolvedValue(completion('{}', 500)),
      ],
      [
        'the response body is not JSON',
        () =>
          fetchMock.mockResolvedValue(new Response('<html>', { status: 200 })),
      ],
      [
        'the completion has no content',
        () =>
          fetchMock.mockResolvedValue(
            new Response(JSON.stringify({ choices: [] }), { status: 200 }),
          ),
      ],
      [
        'the content is not JSON',
        () => fetchMock.mockResolvedValue(completion('Tabii, işte satırlar:')),
      ],
      [
        'the content has no roasts array',
        () => fetchMock.mockResolvedValue(completion('{"lines":[]}')),
      ],
      [
        'a roast is missing',
        (body) =>
          fetchMock.mockResolvedValue(
            completion(JSON.stringify({ roasts: aiRoasts(body).slice(1) })),
          ),
      ],
      [
        'a line is empty',
        (body) =>
          fetchMock.mockResolvedValue(
            completion(
              JSON.stringify({
                roasts: aiRoasts(body).map((roast) => ({
                  ...roast,
                  line: '  ',
                })),
              }),
            ),
          ),
      ],
      [
        'a line is not a string',
        (body) =>
          fetchMock.mockResolvedValue(
            completion(
              JSON.stringify({
                roasts: aiRoasts(body).map((roast) => ({ ...roast, line: 42 })),
              }),
            ),
          ),
      ],
      [
        'the roasts come back in a different order',
        (body) =>
          fetchMock.mockResolvedValue(
            completion(JSON.stringify({ roasts: aiRoasts(body).toReversed() })),
          ),
      ],
    ];

    it.each(failures)(
      'falls back to templates when %s',
      async (_label, arrange) => {
        const target = await startApp(aiEnv);
        const body = liseTayfa('tr');
        arrange(body);

        const response = await postRoasts(target, body);

        expect(response.status).toBe(200);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(response.body).toEqual({
          source: 'template',
          roasts: new TemplateRoastGenerator().generate(body),
        });
      },
    );

    it('falls back to templates when the provider is slower than AI_TIMEOUT_MS', async () => {
      const target = await startApp({ ...aiEnv, AI_TIMEOUT_MS: '30' });
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () =>
              reject(init.signal?.reason as Error),
            );
          }),
      );

      const response = await postRoasts(target, liseTayfa('tr'));

      expect(response.status).toBe(200);
      expect((response.body as RoastResponseBody).source).toBe('template');
      expect(warnMock).toHaveBeenCalledWith(expect.stringContaining('timeout'));
    });

    it('logs only a short reason, never names, lines or the payload', async () => {
      const target = await startApp(aiEnv);
      const body = liseTayfa('tr');
      fetchMock.mockResolvedValue(completion('{}', 503));

      const response = await postRoasts(target, body);
      const result = response.body as RoastResponseBody;
      const logged = warnMock.mock.calls.flat().map(String).join('\n');

      expect(logged).toContain('http_503');
      expect(logged).not.toContain('test-ai-key');
      expect(logged).not.toContain(body.chat.title);
      for (const roast of result.roasts) {
        expect(logged).not.toContain(roast.name);
        expect(logged).not.toContain(roast.line);
      }
    });
  });

  describe('POST /v1/reading', () => {
    const reading = {
      locale: 'tr',
      viewer: 'Mert',
      chat: {
        title: 'Tayfa',
        participantCount: 2,
        totalMessages: 40,
        activeDays: 3,
      },
      participants: [
        {
          name: 'Mert',
          messages: 30,
          sharePercent: 75,
          avgReplyMinutes: 4,
          nightPercent: 10,
        },
        {
          name: 'Emir',
          messages: 10,
          sharePercent: 25,
          avgReplyMinutes: null,
          nightPercent: 0,
        },
      ],
      lines: [
        {
          id: 'd0',
          kind: 'drama',
          name: 'Emir',
          replyTo: 'Mert',
          text: 'ara +90 532 111 22 33 hemen',
        },
      ],
    };

    it('stays on the template and does not call out when no key is set', async () => {
      const target = await startApp();
      const response = await request(target.getHttpServer())
        .post('/v1/reading')
        .send(reading);

      expect(response.status).toBe(200);
      expect(response.body.source).toBe('template');
      expect(response.body.roles.map((role: { name: string }) => role.name)).toEqual([
        'Mert',
        'Emir',
      ]);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('asks the model with the phone number removed', async () => {
      const target = await startApp({
        AI_API_KEY: 'test-ai-key',
        AI_BASE_URL: 'https://ai.example.test/v1/',
        AI_MODEL: 'test-model',
      });
      fetchMock.mockResolvedValue(
        completion(
          JSON.stringify({
            vibeTitle: 'Gece vardiyası',
            vibeLine: 'Az kişi, çok mesaj.',
            roles: [
              { name: 'Mert', title: 'Grubun motoru', line: 'Sohbetin çoğu ondan.' },
              { name: 'Emir', title: 'Kısa cevap', line: 'Az yazıyor.' },
            ],
            captions: [{ id: 'd0', line: 'Emir numara istemiş.' }],
          }),
        ),
      );

      const response = await request(target.getHttpServer())
        .post('/v1/reading')
        .send(reading);
      const body = fetchMock.mock.calls[0]?.[1]?.body;
      const sent = JSON.parse(typeof body === 'string' ? body : '{}') as {
        messages: { content: string }[];
      };

      expect(response.status).toBe(200);
      expect(response.body.source).toBe('ai');
      expect(response.body.vibeTitle).toBe('Gece vardiyası');
      expect(sent.messages[1]?.content).not.toContain('532');
      expect(sent.messages[1]?.content).not.toContain('test-ai-key');
    });
  });
});
