import { Link } from 'react-router-dom'
import type { RecipeSummary } from '../api/types'

export function RecipeCard({ recipe }: { recipe: RecipeSummary }) {
  return (
    <Link to={`/recipes/${recipe.id}`} className="card">
      {recipe.main_image_url ? (
        <img src={recipe.main_image_url} alt={recipe.title} />
      ) : (
        <div className="card-placeholder">Pas d'image</div>
      )}
      <div className="card-body">
        <h3>{recipe.title}</h3>
        <p className="muted">
          {recipe.category.name} · par {recipe.owner_username}
        </p>
        <p className="muted">{recipe.servings} pers.</p>
      </div>
    </Link>
  )
}
