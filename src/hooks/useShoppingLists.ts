import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { ShoppingList, ShoppingListItem } from '@/types'

export interface ShoppingListItemWithRecipe extends ShoppingListItem {
  recipeName: string | null
}

// ── List-level hooks ──────────────────────────────────────────────────────────

export function useShoppingLists(userId: string | undefined) {
  const [lists, setLists] = useState<ShoppingList[]>([])
  const [loading, setLoading] = useState(true)

  const fetchLists = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('shopping_lists')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    setLists(data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => { fetchLists() }, [fetchLists])

  return { lists, loading, refetch: fetchLists }
}

// ── Item-level hook ───────────────────────────────────────────────────────────

export function useShoppingListItems(listId: string | undefined) {
  const [items, setItems] = useState<ShoppingListItemWithRecipe[]>([])
  const [listName, setListName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchItems = useCallback(async () => {
    if (!listId) return
    setLoading(true)

    const [listRes, itemsRes] = await Promise.all([
      supabase.from('shopping_lists').select('name').eq('id', listId).single(),
      supabase
        .from('shopping_list_items')
        .select('*, recipe:recipes!recipe_id(title)')
        .eq('list_id', listId)
        // Sort: section asc, unchecked first, then name asc
        .order('store_section', { ascending: true, nullsFirst: false })
        .order('is_checked', { ascending: true })
        .order('ingredient_name', { ascending: true }),
    ])

    if (listRes.data) setListName(listRes.data.name)

    const raw = itemsRes.data ?? []
    setItems(raw.map(item => ({
      ...item,
      recipeName: (item.recipe as { title: string } | null)?.title ?? null,
    })))

    setLoading(false)
  }, [listId])

  useEffect(() => { fetchItems() }, [fetchItems])

  const toggleItem = async (item: ShoppingListItemWithRecipe) => {
    const updated = !item.is_checked
    setItems(prev => {
      const next = prev.map(i => i.id === item.id ? { ...i, is_checked: updated } : i)
      // Re-sort: unchecked first within each section
      return sortItems(next)
    })
    await supabase.from('shopping_list_items').update({ is_checked: updated }).eq('id', item.id)
  }

  const deleteItem = async (itemId: string) => {
    setItems(prev => prev.filter(i => i.id !== itemId))
    await supabase.from('shopping_list_items').delete().eq('id', itemId)
  }

  const addItem = async (item: Omit<ShoppingListItem, 'id'>) => {
    const { data } = await supabase
      .from('shopping_list_items')
      .insert(item)
      .select()
      .single()
    if (data) {
      setItems(prev => sortItems([...prev, { ...data, recipeName: null }]))
    }
  }

  const updateItem = async (
    itemId: string,
    updates: Pick<ShoppingListItem, 'quantity' | 'unit'>
  ) => {
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, ...updates } : i))
    await supabase.from('shopping_list_items').update(updates).eq('id', itemId)
  }

  const clearChecked = async () => {
    if (!listId) return
    const checkedIds = items.filter(i => i.is_checked).map(i => i.id)
    if (!checkedIds.length) return
    setItems(prev => prev.filter(i => !i.is_checked))
    await supabase.from('shopping_list_items').delete().in('id', checkedIds)
  }

  return { items, listName, loading, toggleItem, deleteItem, addItem, updateItem, clearChecked, refetch: fetchItems }
}

// ── Standalone helpers ────────────────────────────────────────────────────────

export async function createShoppingList(userId: string, name: string): Promise<ShoppingList | null> {
  const { data } = await supabase
    .from('shopping_lists')
    .insert({ user_id: userId, name })
    .select()
    .single()
  return data
}

export async function deleteShoppingList(listId: string) {
  await supabase.from('shopping_lists').delete().eq('id', listId)
}

export async function addIngredientsToList(
  listId: string,
  ingredients: {
    ingredient_name: string
    quantity: string | null
    unit: string | null
    store_section: string | null
    recipe_id: string | null
  }[]
) {
  if (!ingredients.length) return
  await supabase.from('shopping_list_items').insert(
    ingredients.map(i => ({ ...i, list_id: listId, is_checked: false }))
  )
}

// ── Sort helper ───────────────────────────────────────────────────────────────

function sortItems(items: ShoppingListItemWithRecipe[]): ShoppingListItemWithRecipe[] {
  return [...items].sort((a, b) => {
    const sectionA = a.store_section ?? 'Other'
    const sectionB = b.store_section ?? 'Other'
    if (sectionA !== sectionB) return sectionA.localeCompare(sectionB)
    if (a.is_checked !== b.is_checked) return a.is_checked ? 1 : -1
    return a.ingredient_name.localeCompare(b.ingredient_name)
  })
}
