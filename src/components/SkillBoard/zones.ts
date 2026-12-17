/** Drop target id for a saved group's tab. */
export const groupZoneId = (groupId: string) => `group:${groupId}`
export const groupIdOf = (zoneId: string) => (zoneId.startsWith('group:') ? zoneId.slice('group:'.length) : null)
