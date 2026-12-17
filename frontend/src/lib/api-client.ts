export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  details: FieldErrorDetail[];
}

export type ApiErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_DISABLED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'METHOD_NOT_ALLOWED'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | (string & {});
  readonly details: FieldErrorDetail[];

  constructor(
    status: number,
    code: ApiErrorCode | (string & {}),
    message: string,
    details: FieldErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const VIETNAMESE_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  INVALID_CREDENTIALS: 'Tên đăng nhập/email hoặc mật khẩu không đúng.',
  ACCOUNT_DISABLED: 'Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị đào tạo.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  VALIDATION_ERROR: 'Dữ liệu nhập chưa hợp lệ. Vui lòng kiểm tra lại.',
  BAD_REQUEST: 'Yêu cầu không hợp lệ.',
  NOT_FOUND: 'Không tìm thấy tài nguyên được yêu cầu.',
  CONFLICT: 'Dữ liệu xung đột với trạng thái hiện tại.',
  METHOD_NOT_ALLOWED: 'Phương thức HTTP không được hỗ trợ cho yêu cầu này.',
  NETWORK_ERROR: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.',
  INTERNAL_ERROR: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
};

export function mapErrorToVietnameseMessage(code: string, fallback?: string): string {
  const mapped = VIETNAMESE_ERROR_MESSAGES[code as ApiErrorCode];
  return mapped || fallback || 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';
}

export interface ApiClientConfig {
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
  fetchImpl?: typeof fetch;
}

export interface RequestOptions {
  skipUnauthorizedHook?: boolean;
  signal?: AbortSignal;
}

export function createApiClient(config: ApiClientConfig) {
  const fetchFn = config.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    const headers = new Headers({ Accept: 'application/json' });
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }
    const token = config.getToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    let response: Response;
    try {
      response = await fetchFn(`${config.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: options.signal,
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', mapErrorToVietnameseMessage('NETWORK_ERROR'));
    }

    const text = await response.text();
    const parsed = parseJsonSafe(text);

    if (!response.ok) {
      if (response.status === 401 && !options.skipUnauthorizedHook) {
        config.onUnauthorized();
      }
      const payload = isApiErrorPayload(parsed) ? parsed : null;
      const code = payload?.error ?? (response.status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR');
      const message = mapErrorToVietnameseMessage(code, payload?.message);
      throw new ApiError(response.status, code, message, payload?.details ?? []);
    }

    if (!text) {
      return undefined as T;
    }
    return parsed as T;
  }

  return {
    get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>('POST', path, body, options),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>('PUT', path, body, options),
    del: <T>(path: string, options?: RequestOptions) =>
      request<T>('DELETE', path, undefined, options),
  };
}

function parseJsonSafe(raw: string): unknown {
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiErrorPayload).error === 'string'
  );
}
