import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../api/client'
import { recipeApi } from '../api/endpoints'
import type { RecipeComment, RecipeDetail } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { CommentSection } from '../components/CommentSection'
import { ConfirmButton } from '../components/ConfirmButton'
import { formatIngredient, formatMinutes, serveTypeLabel } from '../utils/format'

export function RecipeDetailPage() {
  const { id } = useParams()
  const recipeId = Number(id)
  const navigate = useNavigate()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const { user } = useAuth()
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null)
  const [comments, setComments] = useState<RecipeComment[]>([])
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)

  const loadComments = useCallback(() => {
    recipeApi
      .listComments(recipeId)
      .then(setComments)
      .catch(() => setComments([]))
  }, [recipeId])

  useEffect(() => {
    let cancelled = false
    recipeApi
      .get(recipeId)
      .then((data) => {
        if (!cancelled) {
          setRecipe(data)
        }
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return
        }
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true)
        } else {
          setLoadError(errorMessage(err))
        }
      })
    return () => {
      cancelled = true
    }
  }, [recipeId])

  useEffect(() => {
    loadComments()
  }, [loadComments])

  if (notFound) {
    return <p className="error">Recette introuvable.</p>
  }
  if (loadError) {
    return <p className="error">{loadError}</p>
  }
  if (!recipe) {
    return <p className="status">Chargement...</p>
  }

  const images = recipe.images
  const shownImage =
    images.find((image) => image.id === selectedImageId) ?? images.find((image) => image.is_main) ?? images[0]
  const isOwner = user?.id === recipe.owner_id
  const serveType = serveTypeLabel(recipe.serve_type)

  async function handleDelete() {
    setActionError(null)
    try {
      await recipeApi.remove(recipeId)
      navigate('/', { replace: true })
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  return (
    <article>
      {notice && <p className="notice">{notice}</p>}
      {actionError && <p className="error">{actionError}</p>}

      <div className="row">
        <div>
          <h1>{recipe.title}</h1>
          <p className="muted">
            {recipe.category.name} · par {recipe.owner_username}
          </p>
        </div>
        {isOwner && (
          <div className="actions">
            <Link to={`/recipes/${recipe.id}/edit`}>Modifier</Link>
            <ConfirmButton
              label="Supprimer"
              message="Supprimer cette recette définitivement ?"
              onConfirm={handleDelete}
            />
          </div>
        )}
      </div>

      <section className="gallery">
        {shownImage ? (
          <img className="gallery-main" src={shownImage.url} alt={recipe.title} />
        ) : (
          <div className="card-placeholder gallery-main">Pas d'image</div>
        )}
        {images.length > 1 && (
          <div className="thumbs">
            {images.map((image) => (
              <button key={image.id} type="button" className="thumb-button" onClick={() => setSelectedImageId(image.id)}>
                <img src={image.url} alt="" className={image.id === shownImage?.id ? 'selected' : ''} />
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="detail-meta muted">
        <span>Préparation : {formatMinutes(recipe.prep_time_min)}</span>
        <span>Cuisson : {formatMinutes(recipe.cook_time_min)}</span>
        <span>Portions : {recipe.servings}</span>
        {serveType && <span>Type de service : {serveType}</span>}
      </div>
      {recipe.description && <p>{recipe.description}</p>}

      <section className="section">
        <h2>Ingrédients</h2>
        <ul>
          {recipe.ingredients.map((item, index) => (
            <li key={index}>{formatIngredient(item)}</li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h2>Étapes</h2>
        <ol>
          {recipe.steps.map((step, index) => (
            <li key={index}>{step.instruction}</li>
          ))}
        </ol>
      </section>

      <CommentSection recipeId={recipe.id} comments={comments} onChanged={loadComments} />
    </article>
  )
}
