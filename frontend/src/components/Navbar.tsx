import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        Ninja Creamy
      </Link>
      <nav className="nav-links">
        <NavLink to="/">Recettes</NavLink>
        {user ? (
          <>
            <NavLink to="/recipes/new">Nouvelle recette</NavLink>
            <span className="muted">{user.username}</span>
            <button type="button" className="link-button" onClick={handleLogout}>
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Connexion</NavLink>
            <NavLink to="/register">Inscription</NavLink>
          </>
        )}
      </nav>
    </header>
  )
}
