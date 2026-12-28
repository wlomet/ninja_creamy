import { apiRequest } from './client'
import type { Category, Page, RecipeComment, RecipeDetail, RecipeImage, RecipeInput, RecipeSummary, RegisterPayload, Token, User } from './types'

type RecipeFilters = {
  search?: string
  category_id?: number
  page?: number
  page_size?: number
}

export const authApi = {
  register: (payload: RegisterPayload) => apiRequest<User>('/auth/register', { method: 'POST', json: payload }),
  login: (email: string, password: string) => apiRequest<Token>('/auth/login', { method: 'POST', json: { email, password } }),
  me: () => apiRequest<User>('/auth/me'),
}

export const categoryApi = {
  list: () => apiRequest<Category[]>('/categories'),
}

export const recipeApi = {
  list: (filters: RecipeFilters) => apiRequest<Page<RecipeSummary>>('/recipes', { query: filters }),
  get: (id: number) => apiRequest<RecipeDetail>(`/recipes/${id}`),
  create: (input: RecipeInput) => apiRequest<RecipeDetail>('/recipes', { method: 'POST', json: input }),
  update: (id: number, input: RecipeInput) => apiRequest<RecipeDetail>(`/recipes/${id}`, { method: 'PUT', json: input }),
  remove: (id: number) => apiRequest<void>(`/recipes/${id}`, { method: 'DELETE' }),
  uploadImage: (recipeId: number, file: File) => {
    const body = new FormData()
    body.append('file', file)
    return apiRequest<RecipeImage>(`/recipes/${recipeId}/images`, { method: 'POST', body })
  },
  setMainImage: (recipeId: number, imageId: number) =>
    apiRequest<RecipeImage>(`/recipes/${recipeId}/images/${imageId}`, { method: 'PATCH' }),
  deleteImage: (recipeId: number, imageId: number) =>
    apiRequest<void>(`/recipes/${recipeId}/images/${imageId}`, { method: 'DELETE' }),
  listComments: (recipeId: number) => apiRequest<RecipeComment[]>(`/recipes/${recipeId}/comments`),
  addComment: (recipeId: number, content: string) =>
    apiRequest<RecipeComment>(`/recipes/${recipeId}/comments`, { method: 'POST', json: { content } }),
}

export const commentApi = {
  remove: (id: number) => apiRequest<void>(`/comments/${id}`, { method: 'DELETE' }),
}
