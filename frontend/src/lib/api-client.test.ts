import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, mapErrorToVietnameseMessage } from './api-client';

describe('apiClient', () => {
  it('attaches Bearer token and returns parsed JSON on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 1, username: 'admin' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createApiClient({
      baseUrl: '/api/v1',
      getToken: () => 'jwt-123',
      onUnauthorized: vi.fn(),
      fetchImpl: fetchMock,
    });

    const data = await client.get<{ id: number; username: string }>('/auth/me');
    expect(data).toEqual({ id: 1, username: 'admin' });

    const [, init] = fetchMock.mock.calls[0];
    expect((init?.headers as Headers).get('Authorization')).toBe('Bearer jwt-123');
  });

  it('triggers onUnauthorized when receiving 401 on authenticated requests unless skipped', async () => {
    const onUnauthorized = vi.fn();
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            timestamp: '2026-12-17T00:00:00Z',
            status: 401,
            error: 'UNAUTHORIZED',
            message: 'Authentication required',
            details: [],
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    const client = createApiClient({
      baseUrl: '/api/v1',
      getToken: () => 'expired-token',
      onUnauthorized,
      fetchImpl: fetchMock,
    });

    await expect(client.get('/auth/me')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    await expect(
      client.post('/auth/login', { identifier: 'a', password: 'b' }, { skipUnauthorizedHook: true }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('handles network errors and non-JSON error responses cleanly with Vietnamese messages', async () => {
    const networkFetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const client = createApiClient({
      baseUrl: '/api/v1',
      getToken: () => null,
      onUnauthorized: vi.fn(),
      fetchImpl: networkFetch,
    });

    await expect(client.get('/auth/me')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });

    expect(mapErrorToVietnameseMessage('INVALID_CREDENTIALS')).toContain('không đúng');
    expect(mapErrorToVietnameseMessage('ACCOUNT_DISABLED')).toContain('vô hiệu hóa');
  });

  it('rethrows AbortError directly instead of converting to NETWORK_ERROR', async () => {
    const controller = new AbortController();
    const abortErr = new DOMException('The operation was aborted.', 'AbortError');
    const fetchMock = vi.fn().mockImplementation(() => {
      controller.abort();
      return Promise.reject(abortErr);
    });

    const client = createApiClient({
      baseUrl: '/api/v1',
      getToken: () => 'jwt-123',
      onUnauthorized: vi.fn(),
      fetchImpl: fetchMock,
    });

    await expect(client.get('/auth/me', { signal: controller.signal })).rejects.toBe(abortErr);
  });

  it('maps non-JSON 4xx responses by HTTP status instead of defaulting to INTERNAL_ERROR', async () => {
    const cases: Array<[number, string]> = [
      [400, 'BAD_REQUEST'],
      [403, 'FORBIDDEN'],
      [404, 'NOT_FOUND'],
      [405, 'METHOD_NOT_ALLOWED'],
      [406, 'NOT_ACCEPTABLE'],
      [409, 'CONFLICT'],
      [415, 'UNSUPPORTED_MEDIA_TYPE'],
    ];

    for (const [status, expectedCode] of cases) {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response('<html>Error</html>', {
          status,
          headers: { 'Content-Type': 'text/html' },
        }),
      );
      const client = createApiClient({
        baseUrl: '/api/v1',
        getToken: () => 'jwt-123',
        onUnauthorized: vi.fn(),
        fetchImpl: fetchMock,
      });

      await expect(client.get('/test')).rejects.toMatchObject({
        status,
        code: expectedCode,
      });
    }
  });
});
