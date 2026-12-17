/** Drop target id for a saved group's tab. */
export const groupZoneId = (groupId: string) => `group:${groupId}`
export const groupIdOf = (zoneId: string) => (zoneId.startsWith('group:') ? zoneId.slice('group:'.length) : null)

/** Drop target id for a section inside the active group (its box, or its tile when collapsed). */
export const sectionZoneId = (sectionId: string) => `section:${sectionId}`
export const sectionIdOf = (zoneId: string) => (zoneId.startsWith('section:') ? zoneId.slice('section:'.length) : null)
