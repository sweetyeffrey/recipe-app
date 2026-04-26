import { useState, useMemo } from 'react'
import { Search, Check, BookOpen, Loader2 } from 'lucide-react'
import { createShoppingList, addIngredientsToList } from '@/hooks/useShoppingLists'
import { useRecipes } from '@/hooks/useRecipes'
import { supabase } from '@/lib/supabase'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/utils/cn'
import toast from 'react-hot-toast'

type Mode = 'empty' | 'recipes'

interface CreateListModalProps {
  userId: string
  onCreated: (listId: string) => void
  onClose: () => void
}

export function CreateListModal({ userId, onCreated, onClose }: CreateListModalProps) {
  const { recipes, loading: recipesLoading } = useRecipes(userId)
  const [mode, setMode] = useState<Mode>('empty')
  const [name, setName] = useState('')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [creating, setCreating] = useState(false)

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return q ? recipes.filter(r => r.title.toLowerCase().includes(q)) : recipes
  }, [recipes, search])

  const toggleRecipe = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filtered.map(r => r.id)))
    }
  }

  const handleCreate = async () => {
    const listName = name.trim() || (mode === 'recipes' && selectedIds.size > 0
      ? `${recipes.find(r => r.id === [...selectedIds][0])?.title ?? 'My'} groceries`
      : 'My Shopping List')

    setCreating(true)
    try {
      const list = await createShoppingList(userId, listName)
      if (!list) throw new Error('Failed to create list')

      if (mode === 'recipes' && selectedIds.size > 0) {
        const { data: ingredients } = await supabase
          .from('ingredients')
          .select('*')
          .in('recipe_id', [...selectedIds])

        if (ingredients?.length) {
          await addIngredientsToList(
            list.id,
            ingredients.map(i => ({
              ingredient_name: i.name,
              quantity: i.quantity,
              unit: i.unit,
              store_section: i.store_section,
              recipe_id: i.recipe_id,
            }))
          )
        }
      }

      toast.success('List created!')
      onCreated(list.id)
    } catch {
      toast.error('Failed to create list')
    } finally {
      setCreating(false)
    }
  }

  const canCreate = mode === 'empty' || selectedIds.size > 0
  const allFiltered = filtered.length > 0 && selectedIds.size === filtered.length

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-w-md flex flex-col max-h-[90vh]">
        <div className="px-6 pt-5 pb-4 border-b border-gray-100 shrink-0">
          <h2 className="text-base font-semibold text-gray-900">New Shopping List</h2>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* List name */}
          <div>
            <label className="label">List name</label>
            <input
              className="input"
              placeholder={mode === 'empty' ? 'Weeknight Groceries' : 'Auto-filled from recipes'}
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </div>

          {/* Mode toggle */}
          <div className="grid grid-cols-2 gap-2">
            {(['empty', 'recipes'] as const).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-sm font-medium transition-all',
                  mode === m
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                )}
              >
                {m === 'empty' ? (
                  <>
                    <span className="text-lg">📋</span>
                    Start empty
                  </>
                ) : (
                  <>
                    <BookOpen size={18} />
                    From recipes
                  </>
                )}
              </button>
            ))}
          </div>

          {/* Recipe picker */}
          {mode === 'recipes' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="label mb-0">Select recipes</label>
                {recipes.length > 0 && (
                  <button
                    onClick={toggleAll}
                    className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                  >
                    {allFiltered ? 'Deselect all' : 'Select all'}
                  </button>
                )}
              </div>

              {recipes.length > 4 && (
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    className="input pl-8 text-sm"
                    placeholder="Search recipes..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              )}

              {recipesLoading ? (
                <div className="flex justify-center py-6"><Spinner /></div>
              ) : filtered.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No recipes found</p>
              ) : (
                <div className="border border-gray-100 rounded-xl divide-y divide-gray-50 max-h-56 overflow-y-auto">
                  {filtered.map(recipe => {
                    const selected = selectedIds.has(recipe.id)
                    return (
                      <button
                        key={recipe.id}
                        onClick={() => toggleRecipe(recipe.id)}
                        className={cn(
                          'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-gray-50',
                          selected && 'bg-gray-50'
                        )}
                      >
                        <div className={cn(
                          'w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors',
                          selected ? 'bg-gray-900 border-gray-900' : 'border-gray-300'
                        )}>
                          {selected && <Check size={12} className="text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{recipe.title}</p>
                          {recipe.category && (
                            <p className="text-xs text-gray-400">{recipe.category}</p>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}

              {selectedIds.size > 0 && (
                <p className="text-xs text-gray-500 text-center">
                  {selectedIds.size} recipe{selectedIds.size !== 1 ? 's' : ''} selected
                </p>
              )}
            </div>
          )}
        </div>

        <div className="px-6 pb-5 pt-3 border-t border-gray-100 flex gap-2 shrink-0">
          <button onClick={onClose} disabled={creating} className="btn-secondary flex-1">
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={creating || !canCreate}
            className="btn-primary flex-1"
          >
            {creating ? <Loader2 size={16} className="animate-spin" /> : null}
            {creating ? 'Creating...' : 'Create List'}
          </button>
        </div>
      </div>
    </div>
  )
}
