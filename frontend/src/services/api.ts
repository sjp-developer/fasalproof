import {
  CompletenessResult,
  CropLossReport,
  DashboardStats,
  EvidenceItem,
  Language,
  SubmissionRecordItem,
  TimelineEventItem,
  User,
  UserRole,
} from '../types';

export function resolveApiBase(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const API_BASE = resolveApiBase(import.meta.env.VITE_API_BASE_URL);

export function resolveFileUrl(url?: string, base: string = API_BASE): string {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('blob:') ||
    url.startsWith('data:')
  ) {
    return url;
  }
  if (url.startsWith('/api/')) {
    return `${base}${url.slice(4)}`;
  }
  return url;
}

type UnauthorizedHandler = () => void;
let onUnauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;
  code: string;
  data: Record<string, unknown>;

  constructor(message: string, status: number, code = 'API_ERROR', data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

function getToken(): string | null {
  return localStorage.getItem('fasalproof_token');
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  isMultipart = false
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (options.headers) {
    Object.assign(headers, options.headers as Record<string, string>);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { error: text };
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      onUnauthorizedHandler?.();
    }
    throw new ApiError(
      String(json.error || `Request failed (${res.status})`),
      res.status,
      String(json.code || 'HTTP_ERROR'),
      json
    );
  }

  return json as T;
}

export const api = {
  health: () => request<{ status: string; ai_mode: string }>('/health'),

  demoLogin: (payload: {
    mode: 'demo_farmer' | 'simulated_otp';
    mobile?: string;
    otp?: string;
    name?: string;
    role?: UserRole;
    language?: Language;
  }) =>
    request<{ token: string; user: User; auth_mode: string; notice: string }>(
      '/auth/demo-login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getMe: () => request<{ user: User }>('/users/me'),

  updateMe: (payload: Partial<Pick<User, 'name' | 'role' | 'language'>>) =>
    request<{ user: User }>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getDashboardStats: () =>
    request<{ is_demo: boolean; stats: DashboardStats; recent_reports: CropLossReport[] }>(
      '/dashboard/stats'
    ),

  listReports: (params?: { search?: string; status?: string; crop?: string; sort?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.crop) qs.set('crop', params.crop);
    if (params?.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return request<{ reports: CropLossReport[] }>(`/reports${query ? `?${query}` : ''}`);
  },

  createReport: (payload: Record<string, unknown>) =>
    request<{ report: CropLossReport; completeness: CompletenessResult }>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getReport: (reportId: string) =>
    request<{ report: CropLossReport; completeness: CompletenessResult }>(
      `/reports/${encodeURIComponent(reportId)}`
    ),

  updateReport: (reportId: string, payload: Record<string, unknown>) =>
    request<{ report: CropLossReport; completeness: CompletenessResult }>(
      `/reports/${encodeURIComponent(reportId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  validateReport: (reportId: string) =>
    request<{ completeness: CompletenessResult; report: CropLossReport }>(
      `/reports/${encodeURIComponent(reportId)}/validate`,
      { method: 'POST' }
    ),

  generateReport: (reportId: string, payload: Record<string, unknown> = {}) =>
    request<{ report: CropLossReport; completeness: CompletenessResult; pdf_url: string }>(
      `/reports/${encodeURIComponent(reportId)}/generate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  uploadEvidence: (reportId: string, formData: FormData) =>
    request<{ evidence: EvidenceItem; completeness: CompletenessResult; report: CropLossReport }>(
      `/reports/${encodeURIComponent(reportId)}/evidence`,
      {
        method: 'POST',
        body: formData,
      },
      true
    ),

  deleteEvidence: (reportId: string, evidenceId: string) =>
    request<{ deleted: boolean; completeness: CompletenessResult; report: CropLossReport }>(
      `/reports/${encodeURIComponent(reportId)}/evidence/${encodeURIComponent(evidenceId)}`,
      { method: 'DELETE' }
    ),

  recordSubmissionAttempt: (
    reportId: string,
    payload: { channel: string; ticket_number?: string; notes?: string }
  ) =>
    request<{ submission: SubmissionRecordItem; report: CropLossReport }>(
      `/reports/${encodeURIComponent(reportId)}/submission-attempt`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  recordAcknowledgement: (
    reportId: string,
    payload: { channel: string; ticket_number: string; notes?: string }
  ) =>
    request<{ submission: SubmissionRecordItem; report: CropLossReport }>(
      `/reports/${encodeURIComponent(reportId)}/acknowledgement`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getTimeline: (reportId: string) =>
    request<{ report_id: string; events: TimelineEventItem[] }>(
      `/reports/${encodeURIComponent(reportId)}/timeline`
    ),

  parseVoiceText: (text: string) =>
    request<{ intent: string; extracted: Record<string, unknown>; raw_text: string }>(
      '/voice/parse',
      {
        method: 'POST',
        body: JSON.stringify({ text }),
      }
    ),

  downloadPdfBlob: async (reportId: string): Promise<Blob> => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/reports/${encodeURIComponent(reportId)}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      if (res.status === 401) {
        onUnauthorizedHandler?.();
      }
      throw new ApiError('Failed to download report PDF', res.status);
    }
    return res.blob();
  },
};
