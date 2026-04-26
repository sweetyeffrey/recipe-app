import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Recipe, RecipeWithDetails, Ingredient, Step } from '@/types'

export function useRecipes(userId: string | undefined) {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)

  const fetchRecipes = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    setRecipes(data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    fetchRecipes()
  }, [fetchRecipes])

  return { recipes, loading, refetch: fetchRecipes }
}

export function useRecipe(recipeId: string | undefined) {
  const [recipe, setRecipe] = useState<RecipeWithDetails | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchRecipe = useCallback(async () => {
    if (!recipeId) return
    setLoading(true)
    const [recipeRes, ingredientsRes, stepsRes, notesRes] = await Promise.all([
      supabase.from('recipes').select('*').eq('id', recipeId).single(),
      supabase.from('ingredients').select('*').eq('recipe_id', recipeId).order('id'),
      supabase.from('steps').select('*').eq('recipe_id', recipeId).order('step_number'),
      supabase.from('notes').select('*').eq('recipe_id', recipeId),
    ])
    if (recipeRes.data) {
      setRecipe({
        ...recipeRes.data,
        ingredients: ingredientsRes.data ?? [],
        steps: stepsRes.data ?? [],
        notes: notesRes.data ?? [],
      })
    }
    setLoading(false)
  }, [recipeId])

  useEffect(() => {
    fetchRecipe()
  }, [fetchRecipe])

  return { recipe, loading, refetch: fetchRecipe }
}

export async function saveRecipe(
  userId: string,
  recipeData: Partial<Recipe>,
  ingredients: Omit<Ingredient, 'id' | 'recipe_id'>[],
  steps: Omit<Step, 'id' | 'recipe_id'>[],
  noteContent: string,
  existingRecipeId?: string
): Promise<{ id: string } | null> {
  if (existingRecipeId) {
    const { error } = await supabase
      .from('recipes')
      .update({ ...recipeData, user_id: userId })
      .eq('id', existingRecipeId)
    if (error) throw error

    await Promise.all([
      supabase.from('ingredients').delete().eq('recipe_id', existingRecipeId),
      supabase.from('steps').delete().eq('recipe_id', existingRecipeId),
      supabase.from('notes').delete().eq('recipe_id', existingRecipeId),
    ])

    await Promise.all([
      ingredients.length > 0 && supabase.from('ingredients').insert(
        ingredients.map(i => ({ ...i, recipe_id: existingRecipeId }))
      ),
      steps.length > 0 && supabase.from('steps').insert(
        steps.map(s => ({ ...s, recipe_id: existingRecipeId }))
      ),
      noteContent.trim() && supabase.from('notes').insert({
        recipe_id: existingRecipeId, content: noteContent.trim()
      }),
    ])
    return { id: existingRecipeId }
  } else {
    const { data, error } = await supabase
      .from('recipes')
      .insert({ ...recipeData, user_id: userId, tags: recipeData.tags ?? [] })
      .select('id')
      .single()
    if (error) throw error

    const id = data.id
    await Promise.all([
      ingredients.length > 0 && supabase.from('ingredients').insert(
        ingredients.map(i => ({ ...i, recipe_id: id }))
      ),
      steps.length > 0 && supabase.from('steps').insert(
        steps.map(s => ({ ...s, recipe_id: id }))
      ),
      noteContent.trim() && supabase.from('notes').insert({
        recipe_id: id, content: noteContent.trim()
      }),
    ])
    return { id }
  }
}

export async function deleteRecipe(recipeId: string) {
  await supabase.from('recipes').delete().eq('id', recipeId)
}
