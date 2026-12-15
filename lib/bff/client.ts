export interface ValidationErrorsMap {
  [field: string]: string[];
}

export class BffError extends Error {
  public readonly status: number;
  public readonly errors: ValidationErrorsMap;

  constructor(
    message: string,
    status: number,
    errors: ValidationErrorsMap = {},
  ) {
    super(message);
    this.name = "BffError";
    this.status = status;
    this.errors = errors;
  }
}

interface BffRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function bffFetch<T>(
  path: string,
  options: BffRequestOptions = {},
): Promise<T> {
  const { body, headers, ...rest } = options;
  const resolvedHeaders = new Headers(headers);
  resolvedHeaders.set("Accept", "application/json");

  let serializedBody: string | undefined;
  if (body !== undefined) {
    resolvedHeaders.set("Content-Type", "application/json");
    serializedBody = JSON.stringify(body);
  }

  const response = await fetch(path, {
    ...rest,
    headers: resolvedHeaders,
    body: serializedBody,
    credentials: "same-origin",
    cache: "no-store",
  });

  const rawText = await response.text();
  let parsed: unknown = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      parsed = { message: rawText };
    }
  }

  if (!response.ok) {
    const errorBody = parsed as {
      message?: string;
      errors?: ValidationErrorsMap;
    } | null;

    const firstFieldError = errorBody?.errors
      ? Object.values(errorBody.errors).flat()[0]
      : undefined;

    throw new BffError(
      firstFieldError ?? errorBody?.message ?? "Ocurrió un error al procesar la solicitud.",
      response.status,
      errorBody?.errors ?? {},
    );
  }

  return parsed as T;
}
