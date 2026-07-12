import { HttpParams } from '@angular/common/http';

export function buildHttpParams(
  params: Record<string, string | number | boolean | null | undefined>
): HttpParams {
  return Object.entries(params).reduce((acc, [key, value]) => {
    return value != null ? acc.set(key, String(value)) : acc;
  }, new HttpParams());
}
