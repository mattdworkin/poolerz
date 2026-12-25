export function isId(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

export function isObject(value: unknown) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Missing fields and malformed JSON follow the same validation path.
export async function readBody(request: Request) {
    const body = await request.json().catch(() => null);
    return isObject(body) ? body : {};
}
