import { useState } from 'react'
import type { IngredientItem } from '../api/types'
import {
  UNIT_OPTIONS,
  formatNumber,
  formatScaledIngredient,
  loadUnitPreferences,
  saveUnitPreference,
  type ScalableKind,
  type UnitPreferences,
} from '../utils/units'

const COEFFICIENT_PRESETS = [0.5, 2]

function parsePositive(text: string): number | null {
  const value = Number(text)
  return text.trim() !== '' && value > 0 ? value : null
}

function roundTo(value: number, decimals: number): number {
  return Number(value.toFixed(decimals))
}

export function RecipeIngredients({ ingredients, servings }: { ingredients: IngredientItem[]; servings: number }) {
  const [coefficientText, setCoefficientText] = useState('1')
  const [portionsText, setPortionsText] = useState(String(servings))
  const [preferences, setPreferences] = useState<UnitPreferences>(loadUnitPreferences)
  const multiplier = parsePositive(coefficientText) ?? 1

  function setCoefficient(text: string) {
    setCoefficientText(text)
    const value = parsePositive(text)
    if (value !== null) {
      setPortionsText(String(roundTo(servings * value, 2)))
    }
  }

  function setPortions(text: string) {
    setPortionsText(text)
    const value = parsePositive(text)
    if (value !== null) {
      setCoefficientText(String(roundTo(value / servings, 3)))
    }
  }

  function changePreference(kind: ScalableKind, unit: string) {
    saveUnitPreference(kind, unit)
    setPreferences((current) => ({ ...current, [kind]: unit }))
  }

  return (
    <section className="section">
      <h2>Ingrédients</h2>
      <div className="scaler">
        <label className="field">
          Coefficient
          <input
            type="number"
            min={0}
            step="any"
            value={coefficientText}
            onChange={(event) => setCoefficient(event.target.value)}
          />
        </label>
        <label className="field">
          Nombre de portions
          <input
            type="number"
            min={0}
            step="any"
            value={portionsText}
            onChange={(event) => setPortions(event.target.value)}
          />
        </label>
        <div className="actions">
          {COEFFICIENT_PRESETS.map((preset) => (
            <button key={preset} type="button" className="secondary" onClick={() => setCoefficient(String(preset))}>
              ×{formatNumber(preset)}
            </button>
          ))}
          <button type="button" className="secondary" onClick={() => setCoefficient('1')}>
            Réinitialiser
          </button>
        </div>
        <label className="field">
          Poids affichés en
          <select value={preferences.weight} onChange={(event) => changePreference('weight', event.target.value)}>
            {UNIT_OPTIONS.weight.map((option) => (
              <option key={option.unit} value={option.unit}>
                {option.unit}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Liquides affichés en
          <select value={preferences.liquid} onChange={(event) => changePreference('liquid', event.target.value)}>
            {UNIT_OPTIONS.liquid.map((option) => (
              <option key={option.unit} value={option.unit}>
                {option.unit}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul>
        {ingredients.map((item, index) => (
          <li key={index}>{formatScaledIngredient(item, multiplier, preferences)}</li>
        ))}
      </ul>
    </section>
  )
}
