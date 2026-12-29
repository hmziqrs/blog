export function req(path: string, init?: RequestInit) {
  return new Request(`http://localhost${path}`, init);
}
