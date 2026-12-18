const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(`API ${status}`);
  }
}

// credentials: "include" is required for the session cookie on cross-origin (3000 -> 8080) requests.
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

// 백엔드 에러 응답({ error, issues? })을 화면에 보여줄 한 줄 메시지로 바꾼다
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const body = err.body;
    if (body && typeof body === "object") {
      const issues = "issues" in body ? body.issues : undefined;
      if (Array.isArray(issues) && issues.length > 0) {
        const first: unknown = issues[0];
        if (first && typeof first === "object" && "message" in first && typeof first.message === "string") {
          return `입력값을 확인해 주세요 (${first.message})`;
        }
      }
      if ("error" in body && typeof body.error === "string") {
        return body.error === "invalid request" ? "입력값을 확인해 주세요" : body.error;
      }
    }
    return `요청에 실패했어요 (${err.status})`;
  }
  return "서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요";
}
