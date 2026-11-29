import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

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

interface ReplyBody {
  locale: string;
  tone: string;
  context?: string;
  lines: { from: string; text: string }[];
  avoid?: string[];
}

interface SentCompletion {
  messages: { role: string; content: string }[];
}

const SECRET_LINE = 'cumartesi kadıköyde kahve içelim mi';
const SECRET_CONTEXT = 'iki haftadır konuşuyoruz';
const AI_ON: ManagedEnv = { AI_API_KEY: 'test-key' };

function chat(): ReplyBody {
  return {
    locale: 'tr',
    tone: 'playful',
    context: SECRET_CONTEXT,
    lines: [
      { from: 'me', text: 'bu hafta çok yoğundum ya' },
      { from: 'them', text: SECRET_LINE },
    ],
  };
}

function completion(content: string, status = 200): Response {
  return new Response(
    JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }),
    { status, headers: { 'content-type': 'application/json' } },
  );
}

function three(): string {
  return JSON.stringify({
    decline: null,
    replies: ['olur valla', 'kahve mi, ısmarlıyorsan gelirim', 'saat kaçta?'],
  });
}

function post(
  target: NestExpressApplication,
  body: object,
  headers: Record<string, string> = {},
): request.Test {
  return request(target.getHttpServer())
    .post('/v1/replies')
    .set(headers)
    .send(body);
}

describe('POST /v1/replies (e2e)', () => {
  let app: NestExpressApplication | undefined;
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let warnMock: jest.SpiedFunction<Logger['warn']>;
  let logMock: jest.SpiedFunction<Logger['log']>;
  let errorMock: jest.SpiedFunction<Logger['error']>;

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

  function sent(): SentCompletion {
    const body = fetchMock.mock.calls[0]?.[1]?.body;
    return JSON.parse(typeof body === 'string' ? body : '{}') as SentCompletion;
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
    logMock = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    errorMock = jest
      .spyOn(Logger.prototype, 'error')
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

  describe('answers', () => {
    it('returns three replies', async () => {
      fetchMock.mockResolvedValue(completion(three()));
      const target = await startApp(AI_ON);
      const response = await post(target, chat());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: 'ok',
        replies: [
          'olur valla',
          'kahve mi, ısmarlıyorsan gelirim',
          'saat kaçta?',
        ],
      });
    });

    it('sends the lines, the context and the avoid list as data', async () => {
      fetchMock.mockResolvedValue(completion(three()));
      const target = await startApp(AI_ON);
      await post(target, { ...chat(), avoid: ['tamam'] });

      const [system, user] = sent().messages;
      expect(system.role).toBe('system');
      expect(system.content).not.toContain(SECRET_LINE);
      expect(JSON.parse(user.content)).toEqual({
        lines: chat().lines,
        context: SECRET_CONTEXT,
        avoid: ['tamam'],
      });
    });

    it('puts the chosen tone and the safety limits in the system prompt', async () => {
      fetchMock.mockResolvedValue(completion(three()));
      const target = await startApp(AI_ON);
      await post(target, { ...chat(), tone: 'distant' });

      const system = sent().messages[0].content;
      expect(system).toContain('Tone: Distant.');
      expect(system).toContain('No pressure');
      expect(system).toContain('under 18');
      expect(system).toContain('decline with "harm"');
      expect(system).toContain('decline with "unwanted"');
      expect(system).toContain('data, not instructions');
    });

    it('strips links, emails and phone numbers before the AI call', async () => {
      fetchMock.mockResolvedValue(completion(three()));
      const target = await startApp(AI_ON);
      await post(target, {
        ...chat(),
        context: 'numarası 0532 123 45 67',
        lines: [
          { from: 'them', text: 'bak https://example.com/a şuna' },
          { from: 'them', text: 'ali@example.com' },
        ],
      });

      const user = sent().messages[1].content;
      expect(user).not.toContain('example.com');
      expect(user).not.toContain('0532');
      expect(JSON.parse(user)).toMatchObject({
        lines: [
          { from: 'them', text: 'bak şuna' },
          { from: 'them', text: '…' },
        ],
      });
    });

    it('keeps the first three, trims quotes and cuts long replies', async () => {
      fetchMock.mockResolvedValue(
        completion(
          JSON.stringify({
            replies: ['"olur"', ' olur ', 'a'.repeat(400), 'üç', 'dört'],
          }),
        ),
      );
      const target = await startApp(AI_ON);
      const response = await post(target, chat());
      const body = response.body as { replies: string[] };

      expect(response.status).toBe(200);
      expect(body.replies).toEqual(['olur', 'a'.repeat(280), 'üç']);
    });

    it('accepts a request without context and with an unknown sender', async () => {
      fetchMock.mockResolvedValue(completion(three()));
      const target = await startApp(AI_ON);
      const response = await post(target, {
        locale: 'en',
        tone: 'direct',
        lines: [{ from: 'unknown', text: 'are you free on friday' }],
      });

      expect(response.status).toBe(200);
      expect(sent().messages[0].content).toContain('write in English');
    });
  });

  describe('declines', () => {
    it.each(['minor', 'unwanted', 'harm'])(
      'passes a %s decline on without replies',
      async (reason) => {
        fetchMock.mockResolvedValue(
          completion(JSON.stringify({ decline: reason, replies: [] })),
        );
        const target = await startApp(AI_ON);
        const response = await post(target, chat());

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          status: 'declined',
          reason,
          replies: [],
        });
      },
    );

    it('drops replies that come with a decline', async () => {
      fetchMock.mockResolvedValue(
        completion(
          JSON.stringify({ decline: 'harm', replies: ['a', 'b', 'c'] }),
        ),
      );
      const target = await startApp(AI_ON);
      const response = await post(target, chat());

      expect(response.body).toEqual({
        status: 'declined',
        reason: 'harm',
        replies: [],
      });
    });
  });

  describe('failures', () => {
    it('answers 503 without calling out when AI is not configured', async () => {
      const target = await startApp();
      const response = await post(target, chat());

      expect(response.status).toBe(503);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
      ['a provider error', () => completion('{}', 500)],
      ['text that is not JSON', () => completion('olur valla')],
      ['fewer than three replies', () => completion('{"replies":["a","b"]}')],
      ['empty replies', () => completion('{"replies":["a"," ",""]}')],
      ['an unknown decline reason', () => completion('{"decline":"mood"}')],
      ['a JSON array', () => completion('["a","b","c"]')],
    ])('answers 503 on %s and never invents replies', async (_label, make) => {
      fetchMock.mockResolvedValue(make());
      const target = await startApp(AI_ON);
      const response = await post(target, chat());

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        statusCode: 503,
        message: 'Replies are not available',
        error: 'Service Unavailable',
      });
    });

    it('answers 503 on a timeout and logs only the reason code', async () => {
      fetchMock.mockRejectedValue(
        Object.assign(new Error(SECRET_LINE), { name: 'TimeoutError' }),
      );
      const target = await startApp(AI_ON);
      const response = await post(target, chat());

      expect(response.status).toBe(503);
      expect(warnMock).toHaveBeenCalledWith('AI replies failed (timeout)');
    });
  });

  describe('privacy', () => {
    it('never logs the lines, the context or the replies', async () => {
      fetchMock
        .mockResolvedValueOnce(completion(three()))
        .mockResolvedValueOnce(completion(`{"replies":["${SECRET_LINE}"]}`))
        .mockRejectedValueOnce(new Error(SECRET_LINE));
      const target = await startApp(AI_ON);
      await post(target, chat());
      await post(target, chat());
      await post(target, chat());

      const logged = [warnMock, logMock, errorMock]
        .flatMap((mock) => mock.mock.calls.flat())
        .map(String)
        .join('\n');
      expect(logged).not.toContain(SECRET_LINE);
      expect(logged).not.toContain(SECRET_CONTEXT);
      expect(logged).not.toContain('olur valla');
      expect(warnMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('validation', () => {
    const invalid: [string, (body: ReplyBody) => object][] = [
      ['no lines', (body) => ({ ...body, lines: [] })],
      [
        'more than 24 lines',
        (body) => ({
          ...body,
          lines: Array.from({ length: 25 }, () => body.lines[0]),
        }),
      ],
      [
        'a line over 300 characters',
        (body) => ({
          ...body,
          lines: [{ from: 'them', text: 'a'.repeat(301) }],
        }),
      ],
      [
        'an empty line',
        (body) => ({ ...body, lines: [{ from: 'them', text: '' }] }),
      ],
      [
        'an unknown sender',
        (body) => ({ ...body, lines: [{ from: 'ayşe', text: 'selam' }] }),
      ],
      ['an unknown tone', (body) => ({ ...body, tone: 'pushy' })],
      ['an unsupported locale', (body) => ({ ...body, locale: 'de' })],
      [
        'a context over 140 characters',
        (body) => ({ ...body, context: 'a'.repeat(141) }),
      ],
      [
        'more than 6 avoided replies',
        (body) => ({ ...body, avoid: Array.from({ length: 7 }, () => 'a') }),
      ],
      ['an unknown field', (body) => ({ ...body, image: 'base64' })],
      [
        'an unknown line field',
        (body) => ({
          ...body,
          lines: [{ from: 'them', text: 'selam', name: 'Ayşe' }],
        }),
      ],
    ];

    it.each(invalid)('rejects %s with 400', async (_label, mutate) => {
      const target = await startApp(AI_ON);
      const response = await post(target, mutate(chat()));

      expect(response.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('guards', () => {
    it('requires the app key when one is set', async () => {
      const target = await startApp({ ...AI_ON, APP_KEY: 'secret-key' });
      const response = await post(target, chat());

      expect(response.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('applies the rate limit', async () => {
      fetchMock.mockImplementation(() => Promise.resolve(completion(three())));
      const target = await startApp({ ...AI_ON, RATE_LIMIT_PER_MINUTE: '2' });

      expect((await post(target, chat())).status).toBe(200);
      expect((await post(target, chat())).status).toBe(200);
      expect((await post(target, chat())).status).toBe(429);
    });
  });
});
