import type { ServeType } from '../api/types'

export const SERVE_TYPES: { value: ServeType; label: string }[] = [
  { value: 'soft_serve', label: 'Soft Serve' },
  { value: 'scoop', label: 'Scoop' },
  { value: 'both', label: 'Soft Serve et Scoop' },
]

export function serveTypeLabel(value: ServeType | null): string | null {
  return SERVE_TYPES.find((type) => type.value === value)?.label ?? null
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatIngredient(item: { name: string; quantity: string | null; unit: string | null }): string {
  return [item.quantity, item.unit, item.name].filter(Boolean).join(' ')
}
