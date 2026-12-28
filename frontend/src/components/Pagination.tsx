interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Précédent
      </button>
      <span>
        Page {page} sur {totalPages}
      </span>
      <button type="button" className="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Suivant
      </button>
    </nav>
  )
}
