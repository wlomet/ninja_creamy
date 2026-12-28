import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { recipeApi } from '../api/endpoints'
import type { RecipeDetail } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { RecipeForm } from '../components/RecipeForm'

export function RecipeFormPage() {
  const { id } = useParams()
  const isEdit = id !== undefined
  const recipeId = Number(id)
  const { user } = useAuth()
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(isEdit)

  useEffect(() => {
    if (!isEdit) {
      return
    }
    let cancelled = false
    recipeApi
      .get(recipeId)
      .then((data) => {
        if (!cancelled) {
          setRecipe(data)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(errorMessage(err))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [isEdit, recipeId])

  if (isLoading) {
    return <p className="status">Chargement...</p>
  }
  if (loadError) {
    return <p className="error">{loadError}</p>
  }
  if (recipe && recipe.owner_id !== user?.id) {
    return <p className="error">Vous ne pouvez modifier que vos propres recettes.</p>
  }
  return <RecipeForm key={recipe?.id ?? 'new'} recipe={recipe} />
}
