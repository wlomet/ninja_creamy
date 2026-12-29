export interface User {
  id: number
  email: string
  username: string
  created_at: string
}

export interface RegisterPayload {
  email: string
  username: string
  password: string
}

export interface Category {
  id: number
  name: string
}

export type ServeType = 'soft_serve' | 'scoop' | 'both'

export type IngredientKind = 'weight' | 'liquid' | 'other'

// Returned values: kg for weights, L for liquids.
export interface IngredientItem {
  name: string
  kind: IngredientKind
  quantity: number | null
  unit: string | null
}

export interface IngredientInput {
  name: string
  kind: IngredientKind
  quantity: number | null
  unit: string | null
}

export interface StepItem {
  instruction: string
}

export interface RecipeImage {
  id: number
  url: string
  is_main: boolean
}

export interface RecipeSummary {
  id: number
  title: string
  category: Category
  owner_username: string
  main_image_url: string | null
  servings: number
  serve_type: ServeType | null
  created_at: string
}

export interface RecipeDetail {
  id: number
  title: string
  description: string | null
  category: Category
  owner_id: number
  owner_username: string
  servings: number
  serve_type: ServeType | null
  ingredients: IngredientItem[]
  steps: StepItem[]
  images: RecipeImage[]
  created_at: string
  updated_at: string
}

export interface RecipeInput {
  title: string
  description: string | null
  category_id: number
  servings: number
  serve_type: ServeType | null
  ingredients: IngredientInput[]
  steps: StepItem[]
}

export interface RecipeComment {
  id: number
  content: string
  author_id: number
  author_username: string
  created_at: string
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface Token {
  access_token: string
  token_type: string
}
