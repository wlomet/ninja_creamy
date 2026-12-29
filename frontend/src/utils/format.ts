import type { IngredientKind, ServeType } from '../api/types'

export const SERVE_TYPES: { value: ServeType; label: string }[] = [
  { value: 'soft_serve', label: 'Soft Serve' },
  { value: 'scoop', label: 'Scoop' },
  { value: 'both', label: 'Soft Serve et Scoop' },
]

export const INGREDIENT_KINDS: { value: IngredientKind; label: string }[] = [
  { value: 'weight', label: 'Poids' },
  { value: 'liquid', label: 'Liquide' },
  { value: 'other', label: 'Autre' },
]

export function serveTypeLabel(value: ServeType | null): string | null {
  return SERVE_TYPES.find((type) => type.value === value)?.label ?? null
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
}
