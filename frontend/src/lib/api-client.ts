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
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'NOT_ACCEPTABLE'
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
  UNSUPPORTED_MEDIA_TYPE: 'Định dạng dữ liệu gửi lên không được hỗ trợ.',
  NOT_ACCEPTABLE: 'Định dạng phản hồi yêu cầu không được hỗ trợ.',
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
    } catch (err) {
      if (options.signal?.aborted || isAbortError(err)) {
        throw err;
      }
      throw new ApiError(0, 'NETWORK_ERROR', mapErrorToVietnameseMessage('NETWORK_ERROR'));
    }

    const text = await response.text();
    const parsed = parseJsonSafe(text);

    if (!response.ok) {
      if (response.status === 401 && !options.skipUnauthorizedHook) {
        config.onUnauthorized();
      }
      const payload = isApiErrorPayload(parsed) ? parsed : null;
      const code = payload?.error ?? mapStatusToErrorCode(response.status);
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

function isAbortError(err: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' &&
      err instanceof DOMException &&
      err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

function mapStatusToErrorCode(status: number): ApiErrorCode {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 405:
      return 'METHOD_NOT_ALLOWED';
    case 406:
      return 'NOT_ACCEPTABLE';
    case 409:
      return 'CONFLICT';
    case 415:
      return 'UNSUPPORTED_MEDIA_TYPE';
    default:
      return 'INTERNAL_ERROR';
  }
}
