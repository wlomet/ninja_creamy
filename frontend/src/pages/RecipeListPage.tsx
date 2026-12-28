import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { categoryApi, recipeApi } from '../api/endpoints'
import type { Category, RecipeSummary } from '../api/types'
import { Pagination } from '../components/Pagination'
import { RecipeCard } from '../components/RecipeCard'

const PAGE_SIZE = 12

export function RecipeListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const categoryId = searchParams.get('category_id') ?? ''
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const [searchInput, setSearchInput] = useState(search)
  const [categories, setCategories] = useState<Category[]>([])
  const [recipes, setRecipes] = useState<RecipeSummary[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    recipeApi
      .list({
        search: search || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        page,
        page_size: PAGE_SIZE,
      })
      .then((result) => {
        if (cancelled) {
          return
        }
        setRecipes(result.items)
        setTotal(result.total)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(errorMessage(err))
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
  }, [search, categoryId, page])

  function updateParams(changes: Record<string, string>) {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) {
        next.set(key, value)
      } else {
        next.delete(key)
      }
    }
    setSearchParams(next)
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    updateParams({ search: searchInput.trim(), page: '' })
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <section>
      <h1>Recettes</h1>
      <form className="filters" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Rechercher par titre"
          value={searchInput}
          maxLength={100}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <select value={categoryId} onChange={(event) => updateParams({ category_id: event.target.value, page: '' })}>
          <option value="">Toutes les catégories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <button type="submit">Rechercher</button>
      </form>

      {error && <p className="error">{error}</p>}
      {isLoading ? (
        <p className="status">Chargement...</p>
      ) : recipes.length === 0 ? (
        <p className="muted">Aucune recette trouvée.</p>
      ) : (
        <div className="grid">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={(next) => updateParams({ page: String(next) })} />
    </section>
  )
}
