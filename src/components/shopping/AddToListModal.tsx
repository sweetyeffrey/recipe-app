import { useState } from 'react'
import { Check, Plus, ShoppingCart, Loader2 } from 'lucide-react'
import { useShoppingLists, createShoppingList, addIngredientsToList } from '@/hooks/useShoppingLists'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/utils/cn'
import type { Ingredient } from '@/types'
import toast from 'react-hot-toast'

interface AddToListModalProps {
  open: boolean
  onClose: () => void
  userId: string
  ingredients: Ingredient[]
  recipeId: string
  recipeName?: string
}

export function AddToListModal({ open, onClose, userId, ingredients, recipeId, recipeName }: AddToListModalProps) {
  const { lists, loading } = useShoppingLists(userId)
  const [selectedListId, setSelectedListId] = useState<string>('')
  const [newListName, setNewListName] = useState('')
  const [adding, setAdding] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(ingredients.map(i => i.id)))

  if (!open) return null

  const toggleIngredient = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const allSelected = selectedIds.size === ingredients.length
  const toggleAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(ingredients.map(i => i.id)))
  }

  const handleAdd = async () => {
    if (!selectedIds.size) return
    setAdding(true)
    try {
      let listId = selectedListId
      if (!listId) {
        const name = newListName.trim() || (recipeName ? `${recipeName} groceries` : 'My Shopping List')
        const list = await createShoppingList(userId, name)
        if (!list) throw new Error('Failed to create list')
        listId = list.id
      }
      const toAdd = ingredients
        .filter(i => selectedIds.has(i.id))
        .map(i => ({
          ingredient_name: i.name,
          quantity: i.quantity,
          unit: i.unit,
          store_section: i.store_section,
          recipe_id: recipeId,
        }))
      await addIngredientsToList(listId, toAdd)
      toast.success(`Added ${toAdd.length} ingredient${toAdd.length !== 1 ? 's' : ''} to list!`)
      onClose()
    } catch {
      toast.error('Failed to add to list')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-w-md flex flex-col max-h-[90vh]">
        <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
            <ShoppingCart size={16} className="text-gray-600" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Add to Shopping List</h2>
            {recipeName && <p className="text-xs text-gray-400 mt-0.5">From: {recipeName}</p>}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : (
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            {/* List selection */}
            <div>
              <label className="label">Add to list</label>
              <select
                className="input"
                value={selectedListId}
                onChange={e => setSelectedListId(e.target.value)}
              >
                <option value="">Create new list</option>
                {lists.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>

            {!selectedListId && (
              <div>
                <label className="label">New list name</label>
                <input
                  className="input"
                  placeholder={recipeName ? `${recipeName} groceries` : 'My Shopping List'}
                  value={newListName}
                  onChange={e => setNewListName(e.target.value)}
                />
              </div>
            )}

            {/* Ingredient selection */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0">Ingredients</label>
                <button onClick={toggleAll} className="text-xs text-gray-500 hover:text-gray-700 font-medium">
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
              </div>
              <div className="border border-gray-100 rounded-xl divide-y divide-gray-50 max-h-60 overflow-y-auto">
                {ingredients.map(ing => {
                  const selected = selectedIds.has(ing.id)
                  return (
                    <button
                      key={ing.id}
                      onClick={() => toggleIngredient(ing.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-gray-50 transition-colors',
                        selected && 'bg-gray-50'
                      )}
                    >
                      <div className={cn(
                        'w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors',
                        selected ? 'bg-gray-900 border-gray-900' : 'border-gray-300'
                      )}>
                        {selected && <Check size={12} className="text-white" />}
                      </div>
                      <span className="text-sm text-gray-700 flex-1 min-w-0 truncate">
                        {ing.quantity && <span className="text-gray-400">{ing.quantity}{ing.unit ? ` ${ing.unit}` : ''} </span>}
                        {ing.name}
                      </span>
                    </button>
                  )
                })}
              </div>
              {selectedIds.size > 0 && (
                <p className="text-xs text-gray-400 mt-1.5 text-right">
                  {selectedIds.size} of {ingredients.length} selected
                </p>
              )}
            </div>
          </div>
        )}

        <div className="px-5 pb-5 pt-3 border-t border-gray-100 flex gap-2 shrink-0">
          <button onClick={onClose} disabled={adding} className="btn-secondary flex-1">
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={adding || !selectedIds.size}
            className="btn-primary flex-1"
          >
            {adding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            {adding ? 'Adding...' : `Add ${selectedIds.size > 0 ? selectedIds.size : ''} Item${selectedIds.size !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
