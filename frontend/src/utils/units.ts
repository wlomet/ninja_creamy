import type { IngredientItem, IngredientKind } from '../api/types'

export type ScalableKind = Exclude<IngredientKind, 'other'>

export type UnitPreferences = Record<ScalableKind, string>

export interface UnitOption {
  unit: string
  // Count of this unit in one base unit (kg or L).
  unitsPerBase: number
}

export const UNIT_OPTIONS: Record<ScalableKind, UnitOption[]> = {
  weight: [
    { unit: 'g', unitsPerBase: 1000 },
    { unit: 'kg', unitsPerBase: 1 },
  ],
  liquid: [
    { unit: 'ml', unitsPerBase: 1000 },
    { unit: 'cl', unitsPerBase: 100 },
    { unit: 'L', unitsPerBase: 1 },
  ],
}

export const REFERENCE_UNITS: Record<ScalableKind, string> = { weight: 'g', liquid: 'ml' }

const STORAGE_PREFIX = 'ninja_creamy.unit.'

export function isScalable(kind: IngredientKind): kind is ScalableKind {
  return kind !== 'other'
}

export function findUnit(kind: ScalableKind, unit: string): UnitOption {
  return UNIT_OPTIONS[kind].find((option) => option.unit === unit) ?? UNIT_OPTIONS[kind][0]
}

export function loadUnitPreferences(): UnitPreferences {
  return { weight: readPreference('weight'), liquid: readPreference('liquid') }
}

function readPreference(kind: ScalableKind): string {
  const stored = localStorage.getItem(`${STORAGE_PREFIX}${kind}`)
  const isKnown = UNIT_OPTIONS[kind].some((option) => option.unit === stored)
  return isKnown && stored ? stored : REFERENCE_UNITS[kind]
}

export function saveUnitPreference(kind: ScalableKind, unit: string): void {
  localStorage.setItem(`${STORAGE_PREFIX}${kind}`, unit)
}

export function formatNumber(value: number): string {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
}

export function formatScaledIngredient(item: IngredientItem, multiplier: number, preferences: UnitPreferences): string {
  if (item.quantity === null) {
    return [item.unit, item.name].filter(Boolean).join(' ')
  }
  if (!isScalable(item.kind)) {
    return [formatNumber(item.quantity * multiplier), item.unit, item.name].filter(Boolean).join(' ')
  }
  const option = findUnit(item.kind, preferences[item.kind])
  return [formatNumber(item.quantity * multiplier * option.unitsPerBase), option.unit, item.name]
    .filter(Boolean)
    .join(' ')
}
