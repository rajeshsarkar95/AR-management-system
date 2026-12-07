export interface ClassOption {
  _id: string
  name: string
  section?: string
  displayName?: string
}

export function classDisplayName(
  value: string | Pick<ClassOption, 'name' | 'section' | 'displayName'>,
  includeSection = false,
): string {
  if (typeof value === 'string') {
    return /^([1-9]|1[0-2])$/.test(value) ? `Class ${value}` : value
  }

  const name = value.displayName
    || (/^([1-9]|1[0-2])$/.test(value.name) ? `Class ${value.name}` : value.name)
  return includeSection && value.section ? `${name}-${value.section}` : name
}
