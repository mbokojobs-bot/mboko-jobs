/**
 * Helper function for safe JSON fetching.
 * Prevents "Unexpected token '<', '<!doctype'..." errors when server returns HTML instead of JSON.
 */
export async function safeFetchJson<T = any>(url: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    
    if (!res.ok || !contentType.includes('application/json')) {
      console.warn(`[safeFetchJson] Response from ${url} is not valid JSON (status: ${res.status}, contentType: ${contentType})`);
      return null;
    }
    
    return await res.json();
  } catch (err) {
    console.warn(`[safeFetchJson] Failed to fetch or parse JSON from ${url}:`, err);
    return null;
  }
}
