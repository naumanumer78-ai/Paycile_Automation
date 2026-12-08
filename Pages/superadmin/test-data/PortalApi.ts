import { Page, APIResponse } from '@playwright/test';

// Calls the superadmin portal's backend (/portal/api/v1) with the signed-in session's bearer
// token, exactly as the Angular app does. Used by the test-data seeder: it writes through the same
// endpoints the UI forms post to, but without clicking through dozens of forms.
//
// The token and API base are read from the app's own first authenticated request, so the client
// always targets whatever environment config.superadminPortalUrl points at (dev or demo).
export class PortalApi {
  private constructor(
    private readonly page: Page,
    readonly base: string,          // e.g. https://<gateway>/portal/api/v1/
    private readonly token: string, // "Bearer ..." - never log it
    public orgId: number,
  ) {}

  // Reloads the current app route and captures the first API call's bearer token.
  static async fromPage(page: Page): Promise<PortalApi> {
    const first = page.waitForRequest(r => r.url().includes('/api/v1/') && !!r.headers().authorization, { timeout: 60_000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const req = await first;
    const url = req.url();
    const headers = req.headers();
    return new PortalApi(page, url.slice(0, url.indexOf('/api/v1/') + 8), headers.authorization, Number(headers['x-organization-id'] ?? 0));
  }

  private headers(org?: number) {
    return { authorization: this.token, 'x-organization-id': String(org ?? this.orgId) };
  }

  // Unwraps the { success, data, error } envelope and throws with the server's message on failure.
  private async unwrap<T>(method: string, path: string, res: APIResponse): Promise<T> {
    const text = await res.text();
    let body: any = null;
    try { body = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
    if (!res.ok() || (body && body.success === false)) {
      const msg = body?.error?.message ?? body?.error ?? body?.title ?? text.slice(0, 500);
      throw new Error(`${method} ${path} -> ${res.status()}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`);
    }
    return (body && 'data' in body ? body.data : body) as T;
  }

  async get<T = any>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
    const res = await this.page.request.get(this.base + path, { headers: this.headers(), params });
    return this.unwrap<T>('GET', path, res);
  }

  async post<T = any>(path: string, data?: unknown): Promise<T> {
    const res = await this.page.request.post(this.base + path, { headers: this.headers(), data });
    return this.unwrap<T>('POST', path, res);
  }

  async put<T = any>(path: string, data?: unknown): Promise<T> {
    const res = await this.page.request.put(this.base + path, { headers: this.headers(), data });
    return this.unwrap<T>('PUT', path, res);
  }

  async patch<T = any>(path: string, data?: unknown): Promise<T> {
    const res = await this.page.request.patch(this.base + path, { headers: this.headers(), data });
    return this.unwrap<T>('PATCH', path, res);
  }

  async delete<T = any>(path: string): Promise<T> {
    const res = await this.page.request.delete(this.base + path, { headers: this.headers() });
    return this.unwrap<T>('DELETE', path, res);
  }

  // Contracts are multipart with one JSON "Request" field (plus optional Documents).
  async postMultipartRequest<T = any>(path: string, request: unknown): Promise<T> {
    const res = await this.page.request.post(this.base + path, { headers: this.headers(), multipart: { Request: JSON.stringify(request) } });
    return this.unwrap<T>('POST', path, res);
  }

  async putMultipartRequest<T = any>(path: string, request: unknown): Promise<T> {
    const res = await this.page.request.put(this.base + path, { headers: this.headers(), multipart: { Request: JSON.stringify(request) } });
    return this.unwrap<T>('PUT', path, res);
  }
}
