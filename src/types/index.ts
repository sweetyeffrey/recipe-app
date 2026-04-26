export interface Recipe {
  id: string
  user_id: string
  title: string
  description: string | null
  category: string | null
  subcategory: string | null
  tags: string[]
  servings: number | null
  youtube_url: string | null
  source_url: string | null
  image_url: string | null
  created_at: string
}

export interface Ingredient {
  id: string
  recipe_id: string
  name: string
  quantity: string | null
  unit: string | null
  store_section: string | null
}

export interface Step {
  id: string
  recipe_id: string
  step_number: number
  instruction: string
}

export interface Note {
  id: string
  recipe_id: string
  content: string
}

export interface ShoppingList {
  id: string
  user_id: string
  name: string
  created_at: string
}

export interface ShoppingListItem {
  id: string
  list_id: string
  ingredient_name: string
  quantity: string | null
  unit: string | null
  store_section: string | null
  is_checked: boolean
  recipe_id: string | null
}

export interface RecipeWithDetails extends Recipe {
  ingredients: Ingredient[]
  steps: Step[]
  notes: Note[]
}
