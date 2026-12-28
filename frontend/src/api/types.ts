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

export interface IngredientItem {
  name: string
  quantity: string | null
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
  prep_time_min: number
  cook_time_min: number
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
  prep_time_min: number
  cook_time_min: number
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
  prep_time_min: number
  cook_time_min: number
  servings: number
  serve_type: ServeType | null
  ingredients: IngredientItem[]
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
