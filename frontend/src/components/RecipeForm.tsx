import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { categoryApi, recipeApi } from '../api/endpoints'
import type { Category, IngredientItem, IngredientKind, RecipeDetail, RecipeImage, RecipeInput, ServeType } from '../api/types'
import { INGREDIENT_KINDS, SERVE_TYPES } from '../utils/format'
import { REFERENCE_UNITS, UNIT_OPTIONS, findUnit, isScalable } from '../utils/units'
import { ConfirmButton } from './ConfirmButton'
import { ImageUploader } from './ImageUploader'

const MAX_IMAGES = 10

interface IngredientDraft {
  name: string
  kind: IngredientKind
  quantity: string
  unit: string
}

function emptyIngredient(): IngredientDraft {
  return { name: '', kind: 'other', quantity: '', unit: '' }
}

// Weights and liquids are edited in reference units (g, ml) so the saved value round-trips.
function draftFromItem(item: IngredientItem): IngredientDraft {
  if (item.quantity === null || !isScalable(item.kind)) {
    return {
      name: item.name,
      kind: item.kind,
      quantity: item.quantity === null ? '' : String(item.quantity),
      unit: item.unit ?? '',
    }
  }
  const reference = REFERENCE_UNITS[item.kind]
  const quantity = Number((item.quantity * findUnit(item.kind, reference).unitsPerBase).toFixed(6))
  return { name: item.name, kind: item.kind, quantity: String(quantity), unit: reference }
}

export function RecipeForm({ recipe }: { recipe: RecipeDetail | null }) {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState(recipe?.title ?? '')
  const [description, setDescription] = useState(recipe?.description ?? '')
  const [categoryId, setCategoryId] = useState(recipe ? String(recipe.category.id) : '')
  const [serveType, setServeType] = useState<ServeType | ''>(recipe?.serve_type ?? '')
  const [servings, setServings] = useState(recipe?.servings ?? 4)
  const [ingredients, setIngredients] = useState<IngredientDraft[]>(
    recipe ? recipe.ingredients.map(draftFromItem) : [emptyIngredient()],
  )
  const [steps, setSteps] = useState<string[]>(recipe ? recipe.steps.map((step) => step.instruction) : [''])
  const [images, setImages] = useState<RecipeImage[]>(recipe?.images ?? [])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => setError('Impossible de charger les catégories.'))
  }, [])

  function updateIngredient(index: number, field: keyof IngredientDraft, value: string) {
    setIngredients((current) => current.map((item, i) => (i === index ? { ...item, [field]: value } : item)))
  }

  function changeIngredientKind(index: number, kind: IngredientKind) {
    setIngredients((current) =>
      current.map((item, i) =>
        i === index ? { ...item, kind, unit: isScalable(kind) ? REFERENCE_UNITS[kind] : '' } : item,
      ),
    )
  }

  function updateStep(index: number, value: string) {
    setSteps((current) => current.map((step, i) => (i === index ? value : step)))
  }

  function validationMessage(): string | null {
    if (!categoryId) {
      return 'Choisissez une catégorie.'
    }
    if (ingredients.every((item) => item.name.trim() === '')) {
      return 'Ajoutez au moins un ingrédient.'
    }
    if (ingredients.some((item) => item.name.trim() !== '' && isScalable(item.kind) && !(Number(item.quantity) > 0))) {
      return 'Indiquez une quantité positive pour chaque poids et liquide.'
    }
    if (steps.every((step) => step.trim() === '')) {
      return 'Ajoutez au moins une étape.'
    }
    return null
  }

  function buildPayload(): RecipeInput {
    return {
      title: title.trim(),
      description: description.trim() || null,
      category_id: Number(categoryId),
      servings,
      serve_type: serveType || null,
      ingredients: ingredients
        .filter((item) => item.name.trim() !== '')
        .map((item) => ({
          name: item.name.trim(),
          kind: item.kind,
          quantity: item.quantity.trim() === '' ? null : Number(item.quantity),
          unit: item.unit.trim() || null,
        })),
      steps: steps.filter((step) => step.trim() !== '').map((step) => ({ instruction: step.trim() })),
    }
  }

  async function uploadPendingFiles(recipeId: number): Promise<number> {
    let failures = 0
    for (const file of pendingFiles) {
      try {
        await recipeApi.uploadImage(recipeId, file)
      } catch {
        failures += 1
      }
    }
    return failures
  }

  async function refreshImages() {
    if (recipe) {
      const data = await recipeApi.get(recipe.id)
      setImages(data.images)
    }
  }

  async function handleSetMain(imageId: number) {
    if (!recipe) {
      return
    }
    setError(null)
    try {
      await recipeApi.setMainImage(recipe.id, imageId)
      await refreshImages()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handleDeleteImage(imageId: number) {
    if (!recipe) {
      return
    }
    setError(null)
    try {
      await recipeApi.deleteImage(recipe.id, imageId)
      await refreshImages()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = validationMessage()
    if (message) {
      setError(message)
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      const payload = buildPayload()
      const saved = recipe ? await recipeApi.update(recipe.id, payload) : await recipeApi.create(payload)
      const failedUploads = await uploadPendingFiles(saved.id)
      navigate(
        `/recipes/${saved.id}`,
        failedUploads > 0
          ? { state: { notice: `La recette est enregistrée, mais ${failedUploads} image(s) n'ont pas pu être envoyée(s).` } }
          : undefined,
      )
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <h1>{recipe ? 'Modifier la recette' : 'Nouvelle recette'}</h1>
      {error && <p className="error">{error}</p>}

      <section className="form-section stack">
        <label className="field">
          Titre
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={150} required />
        </label>
        <label className="field">
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={5000}
            rows={3}
          />
        </label>
        <div className="form-grid">
          <label className="field">
            Catégorie
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>
              <option value="">Choisir une catégorie</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Type de service
            <select value={serveType} onChange={(event) => setServeType(event.target.value as ServeType | '')}>
              <option value="">Non précisé</option>
              {SERVE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Portions
            <input type="number" min={1} value={servings} onChange={(event) => setServings(Number(event.target.value))} />
          </label>
        </div>
      </section>

      <section className="form-section">
        <h2>Ingrédients</h2>
        {ingredients.map((item, index) => (
          <div key={index} className="ingredient-row">
            <input
              placeholder="Nom"
              value={item.name}
              maxLength={100}
              onChange={(event) => updateIngredient(index, 'name', event.target.value)}
            />
            <select
              aria-label="Type"
              value={item.kind}
              onChange={(event) => changeIngredientKind(index, event.target.value as IngredientKind)}
            >
              {INGREDIENT_KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Quantité"
              min={0}
              step="any"
              value={item.quantity}
              onChange={(event) => updateIngredient(index, 'quantity', event.target.value)}
            />
            {isScalable(item.kind) ? (
              <select
                aria-label="Unité"
                value={item.unit}
                onChange={(event) => updateIngredient(index, 'unit', event.target.value)}
              >
                {UNIT_OPTIONS[item.kind].map((option) => (
                  <option key={option.unit} value={option.unit}>
                    {option.unit}
                  </option>
                ))}
              </select>
            ) : (
              <input
                placeholder="Unité"
                value={item.unit}
                maxLength={30}
                onChange={(event) => updateIngredient(index, 'unit', event.target.value)}
              />
            )}
            <button
              type="button"
              className="secondary"
              disabled={ingredients.length === 1}
              onClick={() => setIngredients((current) => current.filter((_, i) => i !== index))}
            >
              Retirer
            </button>
          </div>
        ))}
        <button
          type="button"
          className="secondary"
          onClick={() => setIngredients((current) => [...current, emptyIngredient()])}
        >
          Ajouter un ingrédient
        </button>
      </section>

      <section className="form-section">
        <h2>Étapes</h2>
        {steps.map((step, index) => (
          <div key={index} className="step-row">
            <textarea
              value={step}
              rows={2}
              maxLength={2000}
              placeholder={`Étape ${index + 1}`}
              onChange={(event) => updateStep(index, event.target.value)}
            />
            <button
              type="button"
              className="secondary"
              disabled={steps.length === 1}
              onClick={() => setSteps((current) => current.filter((_, i) => i !== index))}
            >
              Retirer
            </button>
          </div>
        ))}
        <button type="button" className="secondary" onClick={() => setSteps((current) => [...current, ''])}>
          Ajouter une étape
        </button>
      </section>

      <section className="form-section stack">
        <h2>Images</h2>
        {images.length > 0 && (
          <div className="thumbs">
            {images.map((image) => (
              <div key={image.id} className="thumb-card">
                <img src={image.url} alt="Image de la recette" />
                {image.is_main ? (
                  <span className="badge">Principale</span>
                ) : (
                  <button type="button" className="secondary" onClick={() => handleSetMain(image.id)}>
                    Principale
                  </button>
                )}
                <ConfirmButton
                  label="Supprimer"
                  message="Supprimer cette image ?"
                  onConfirm={() => handleDeleteImage(image.id)}
                />
              </div>
            ))}
          </div>
        )}
        <ImageUploader files={pendingFiles} maxFiles={MAX_IMAGES - images.length} onChange={setPendingFiles} />
      </section>

      <div className="actions">
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
        </button>
        <button type="button" className="secondary" onClick={() => navigate(-1)}>
          Annuler
        </button>
      </div>
    </form>
  )
}
