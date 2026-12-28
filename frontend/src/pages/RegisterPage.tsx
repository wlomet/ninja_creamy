import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await register({ email, username, password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="auth-form stack" onSubmit={handleSubmit}>
      <h1>Inscription</h1>
      {error && <p className="error">{error}</p>}
      <label className="field">
        E-mail
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
      </label>
      <label className="field">
        Nom d'utilisateur
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          minLength={3}
          maxLength={50}
          autoComplete="username"
          required
        />
      </label>
      <label className="field">
        Mot de passe
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          required
        />
        <span className="muted">8 caractères minimum.</span>
      </label>
      <div>
        <button type="submit" disabled={isSubmitting}>
          Créer mon compte
        </button>
      </div>
      <p className="muted">
        Déjà inscrit ? <Link to="/login">Connexion</Link>
      </p>
    </form>
  )
}
