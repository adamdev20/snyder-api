/** Logging terstruktur. Jangan pernah memasukkan token, header, atau body request ke fields. */
export function logWarn(event: string, fields: Record<string, string | number | undefined> = {}): void {
  console.warn(JSON.stringify({ level: 'warn', event, ...fields }));
}

export function logError(event: string, fields: Record<string, string | number | undefined> = {}): void {
  console.error(JSON.stringify({ level: 'error', event, ...fields }));
}
