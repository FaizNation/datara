const request = require('supertest');
const app = require('../../src/app');

function mockJson(payload, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(JSON.stringify(payload)),
  });
}

describe('Unit Tests — AI Service Bridge', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /api/ai/health wraps AI health payload', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => mockJson({ status: 'ok', total_items: 166 }));

    const res = await request(app).get('/api/ai/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'AI service health retrieved',
      data: { status: 'ok', total_items: 166 },
    });
    expect(fetchSpy.mock.calls[0][0]).toMatch(/\/api\/health$/);
  });

  test('POST /api/ai/recommendations forwards body and returns root fields', async () => {
    const aiResult = {
      mode: 'session_hybrid',
      clicked_items: ['Batagor'],
      session_recommendations: [],
      similar_items: [],
      frequently_ordered_together: [],
    };
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => mockJson(aiResult));

    const body = { clicked_items: ['Batagor'], top_k: 4 };
    const res = await request(app).post('/api/ai/recommendations').send(body);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true, ...aiResult });
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toMatch(/\/api\/recommendations$/);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual(body);
  });

  test('GET /api/ai/katalog forwards filters', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() =>
        mockJson({ total: 1, items: [{ nama_item: 'Batagor' }] })
      );

    const res = await request(app).get('/api/ai/katalog?q=ba&kategori=Joglo&limit=5');
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual([{ nama_item: 'Batagor' }]);
    expect(res.body.meta).toEqual({ total: 1 });
    expect(fetchSpy.mock.calls[0][0]).toContain('q=ba');
    expect(fetchSpy.mock.calls[0][0]).toContain('kategori=Joglo');
  });

  test('maps AI 400 to AI_VALIDATION_ERROR and network failure to 502', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() => mockJson({ error: 'top_k invalid' }, 400));
    const bad = await request(app)
      .post('/api/ai/recommendations')
      .send({ top_k: 'abc' });
    expect(bad.statusCode).toBe(400);
    expect(bad.body.code).toBe('AI_VALIDATION_ERROR');

    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('connect ECONNREFUSED'));
    const down = await request(app).get('/api/ai/health');
    expect(down.statusCode).toBe(502);
    expect(down.body.code).toBe('AI_SERVICE_UNAVAILABLE');
  });
});
