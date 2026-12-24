export async function readJson<T>(response: { ok: boolean; json: () => Promise<unknown> }): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok || !data)
    throw new Error((data as { error?: string } | null)?.error || 'Hindi makakonekta. Subukan ulit.')
  return data as T
}
