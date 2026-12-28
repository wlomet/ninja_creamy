import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { commentApi, recipeApi } from '../api/endpoints'
import type { RecipeComment } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { formatDateTime } from '../utils/format'
import { ConfirmButton } from './ConfirmButton'

interface CommentSectionProps {
  recipeId: number
  comments: RecipeComment[]
  onChanged: () => void
}

export function CommentSection({ recipeId, comments, onChanged }: CommentSectionProps) {
  const { user } = useAuth()
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await recipeApi.addComment(recipeId, content.trim())
      setContent('')
      onChanged()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(commentId: number) {
    setError(null)
    try {
      await commentApi.remove(commentId)
      onChanged()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <section className="comments">
      <h2>Commentaires ({comments.length})</h2>
      {error && <p className="error">{error}</p>}
      {comments.length === 0 && <p className="muted">Aucun commentaire pour le moment.</p>}
      <ul className="comment-list">
        {comments.map((comment) => (
          <li key={comment.id}>
            <p>
              <strong>{comment.author_username}</strong>{' '}
              <span className="muted">{formatDateTime(comment.created_at)}</span>
            </p>
            <p>{comment.content}</p>
            {user?.id === comment.author_id && (
              <ConfirmButton
                label="Supprimer"
                message="Supprimer ce commentaire ?"
                onConfirm={() => handleDelete(comment.id)}
              />
            )}
          </li>
        ))}
      </ul>
      {user ? (
        <form className="stack" onSubmit={handleSubmit}>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Votre commentaire"
            required
          />
          <div>
            <button type="submit" disabled={isSubmitting || content.trim() === ''}>
              Publier
            </button>
          </div>
        </form>
      ) : (
        <p>
          <Link to="/login">Connectez-vous</Link> pour commenter.
        </p>
      )}
    </section>
  )
}
