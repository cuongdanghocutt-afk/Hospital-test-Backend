import type { ApiResponse, ApiTraceLog } from '../shared/types';

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatVndCompact(amount: number): string {
  if (Math.abs(amount) >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2)} tỷ`;
  }
  if (Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(0)} tr`;
  }
  return formatVnd(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('vi-VN').format(n);
}

export function formatDateTimeVi(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateVi(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export interface ApiCallResult<T> {
  status: number;
  body: ApiResponse<T>;
  trace: ApiTraceLog;
}

export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  endpoint: string,
  options?: {
    userId?: number;
    body?: unknown;
  }
): Promise<ApiCallResult<T>> {
  const started = performance.now();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options?.userId !== undefined) {
    headers['x-dt01-user-id'] = String(options.userId);
  }
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(endpoint, {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const durationMs = Math.max(1, Math.round(performance.now() - started));
  const json = (await response.json()) as ApiResponse<T>;

  const trace: ApiTraceLog = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    method,
    endpoint,
    status: response.status,
    ruleCode: json.ruleCode,
    procedure: json.procedure,
    durationMs,
    timestamp: json.timestamp ?? new Date().toISOString(),
    requestBody: options?.body,
    responseBody: json,
  };

  return {
    status: response.status,
    body: json,
    trace,
  };
}
