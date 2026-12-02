// lib/setNested.ts
// Question keys can be dot-paths ("jurisdiction.state", "claims.userClaim").
// This builds/merges a nested patch object so it can go straight to
// api.updateIntake without the wizard needing to know about nesting.

export function setNested(obj: Record<string, any>, path: string, value: any): Record<string, any> {
  const keys = path.split(".");
  const result = { ...obj };
  let cursor = result;

  for (let i = 0; i < keys.length - 1; i++) {
    cursor[keys[i]] = { ...(cursor[keys[i]] || {}) };
    cursor = cursor[keys[i]];
  }
  cursor[keys[keys.length - 1]] = value;
  return result;
}

export function getNested(obj: Record<string, any>, path: string): any {
  return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}
