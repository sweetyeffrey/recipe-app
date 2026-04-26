import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Plus, Trash2, CheckCircle, Circle, PackageX,
  Pencil, Check, X, BookOpen,
} from 'lucide-react'
import { useShoppingListItems } from '@/hooks/useShoppingLists'
import type { ShoppingListItemWithRecipe } from '@/hooks/useShoppingLists'
import { ShoppingItemSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/utils/cn'
import toast from 'react-hot-toast'

const STORE_SECTIONS = ['Produce', 'Dairy', 'Meat', 'Bakery', 'Frozen', 'Pantry', 'Beverages', 'Other']

// Section display order
const SECTION_ORDER = ['Produce', 'Dairy', 'Meat', 'Bakery', 'Frozen', 'Pantry', 'Beverages', 'Other']

interface AddItemForm {
  ingredient_name: string
  quantity: string
  unit: string
  store_section: string
}

interface EditState {
  id: string
  quantity: string
  unit: string
}

export function ShoppingListDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { items, listName, loading, toggleItem, deleteItem, addItem, updateItem, clearChecked } =
    useShoppingListItems(id)

  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState<AddItemForm>({
    ingredient_name: '', quantity: '', unit: '', store_section: '',
  })
  const [adding, setAdding] = useState(false)
  const [editState, setEditState] = useState<EditState | null>(null)
  const editQtyRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editState) editQtyRef.current?.focus()
  }, [editState?.id])

  // Group and order sections
  const grouped = items.reduce<Record<string, ShoppingListItemWithRecipe[]>>((acc, item) => {
    const section = item.store_section || 'Other'
    if (!acc[section]) acc[section] = []
    acc[section].push(item)
    return acc
  }, {})

  const sections = [
    ...SECTION_ORDER.filter(s => grouped[s]),
    ...Object.keys(grouped).filter(s => !SECTION_ORDER.includes(s)).sort(),
  ]

  const totalCount = items.length
  const checkedCount = items.filter(i => i.is_checked).length

  // Add item
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !form.ingredient_name.trim()) return
    setAdding(true)
    try {
      await addItem({
        list_id: id,
        ingredient_name: form.ingredient_name.trim(),
        quantity: form.quantity || null,
        unit: form.unit || null,
        store_section: form.store_section || null,
        is_checked: false,
        recipe_id: null,
      })
      setForm({ ingredient_name: '', quantity: '', unit: '', store_section: '' })
      // Keep panel open so user can add multiple items quickly
      document.getElementById('add-name-input')?.focus()
    } catch {
      toast.error('Failed to add item')
    } finally {
      setAdding(false)
    }
  }

  // Inline edit save
  const saveEdit = async () => {
    if (!editState) return
    await updateItem(editState.id, {
      quantity: editState.quantity || null,
      unit: editState.unit || null,
    })
    setEditState(null)
  }

  const handleClearChecked = async () => {
    await clearChecked()
    toast.success('Cleared checked items')
  }

  if (loading) return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/shopping')} className="btn-ghost shrink-0">
          <ArrowLeft size={18} />
        </button>
        <div className="h-6 w-40 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      </div>
      <div className="card overflow-hidden">
        <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50">
          <div className="h-3 w-20 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
        </div>
        <div className="divide-y divide-gray-50 dark:divide-gray-700">
          {Array.from({ length: 6 }).map((_, i) => <ShoppingItemSkeleton key={i} />)}
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => navigate('/shopping')} className="btn-ghost shrink-0">
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100 truncate">
              {listName ?? 'Shopping List'}
            </h1>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              {totalCount} item{totalCount !== 1 ? 's' : ''}
              {checkedCount > 0 && (
                <span className="text-green-600 dark:text-green-400"> · {checkedCount} checked</span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {checkedCount > 0 && (
            <button onClick={handleClearChecked} className="btn-secondary text-xs">
              Clear checked
            </button>
          )}
          <button
            onClick={() => { setShowAdd(s => !s) }}
            className={cn('btn-primary', showAdd && 'bg-gray-700')}
          >
            <Plus size={16} />
            <span className="hidden sm:block">Add Item</span>
          </button>
        </div>
      </div>

      {/* Add item panel */}
      {showAdd && (
        <div className="card p-4 mb-5">
          <form onSubmit={handleAdd}>
            <div className="grid grid-cols-12 gap-2 mb-2">
              <div className="col-span-12 sm:col-span-5">
                <input
                  id="add-name-input"
                  className="input"
                  placeholder="Item name *"
                  value={form.ingredient_name}
                  onChange={e => setForm(f => ({ ...f, ingredient_name: e.target.value }))}
                  autoFocus
                  required
                />
              </div>
              <div className="col-span-5 sm:col-span-2">
                <input
                  className="input"
                  placeholder="Qty"
                  value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                />
              </div>
              <div className="col-span-7 sm:col-span-2">
                <input
                  className="input"
                  placeholder="Unit"
                  value={form.unit}
                  onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                />
              </div>
              <div className="col-span-12 sm:col-span-3">
                <select
                  className="input"
                  value={form.store_section}
                  onChange={e => setForm(f => ({ ...f, store_section: e.target.value }))}
                >
                  <option value="">Section</option>
                  {STORE_SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowAdd(false); setForm({ ingredient_name: '', quantity: '', unit: '', store_section: '' }) }}
                className="btn-secondary flex-1 sm:flex-none"
              >
                Done
              </button>
              <button type="submit" disabled={adding || !form.ingredient_name.trim()} className="btn-primary flex-1">
                <Plus size={16} />
                {adding ? 'Adding...' : 'Add Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Items */}
      {totalCount === 0 ? (
        <EmptyState
          icon={PackageX}
          title="No items yet"
          description="Add items manually, or use 'Add to List' from any recipe page."
          action={
            <button onClick={() => setShowAdd(true)} className="btn-primary">
              <Plus size={16} />
              Add First Item
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {sections.map(section => {
            const sectionItems = grouped[section]
            const unchecked = sectionItems.filter(i => !i.is_checked)
            const checked = sectionItems.filter(i => i.is_checked)

            return (
              <div key={section} className="card overflow-hidden">
                {/* Section header */}
                <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{section}</p>
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    {unchecked.length}/{sectionItems.length}
                  </span>
                </div>

                <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {/* Unchecked items */}
                  {unchecked.map(item => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      editState={editState}
                      editQtyRef={editQtyRef}
                      onToggle={() => toggleItem(item)}
                      onDelete={() => deleteItem(item.id)}
                      onStartEdit={() => setEditState({ id: item.id, quantity: item.quantity ?? '', unit: item.unit ?? '' })}
                      onEditChange={patch => setEditState(prev => prev ? { ...prev, ...patch } : prev)}
                      onSaveEdit={saveEdit}
                      onCancelEdit={() => setEditState(null)}
                    />
                  ))}

                  {/* Checked items at bottom */}
                  {checked.length > 0 && unchecked.length > 0 && (
                    <div className="px-4 py-1.5 bg-gray-50/50 dark:bg-gray-800/30">
                      <p className="text-xs text-gray-400 dark:text-gray-500">Checked</p>
                    </div>
                  )}
                  {checked.map(item => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      editState={editState}
                      editQtyRef={editQtyRef}
                      onToggle={() => toggleItem(item)}
                      onDelete={() => deleteItem(item.id)}
                      onStartEdit={() => setEditState({ id: item.id, quantity: item.quantity ?? '', unit: item.unit ?? '' })}
                      onEditChange={patch => setEditState(prev => prev ? { ...prev, ...patch } : prev)}
                      onSaveEdit={saveEdit}
                      onCancelEdit={() => setEditState(null)}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Item row component ────────────────────────────────────────────────────────

interface ItemRowProps {
  item: ShoppingListItemWithRecipe
  editState: EditState | null
  editQtyRef: React.RefObject<HTMLInputElement | null>
  onToggle: () => void
  onDelete: () => void
  onStartEdit: () => void
  onEditChange: (patch: Partial<EditState>) => void
  onSaveEdit: () => void
  onCancelEdit: () => void
}

function ItemRow({
  item, editState, editQtyRef,
  onToggle, onDelete, onStartEdit, onEditChange, onSaveEdit, onCancelEdit,
}: ItemRowProps) {
  const isEditing = editState?.id === item.id

  return (
    <div className={cn(
      'flex items-center gap-3 px-4 py-3 group transition-colors',
      item.is_checked ? 'bg-gray-50/70 dark:bg-gray-800/40' : 'bg-white dark:bg-transparent',
    )}>
      {/* Checkbox */}
      <button
        onClick={onToggle}
        className={cn(
          'shrink-0 transition-colors',
          item.is_checked ? 'text-green-500' : 'text-gray-300 hover:text-gray-500'
        )}
      >
        {item.is_checked
          ? <CheckCircle size={21} />
          : <Circle size={21} />
        }
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-sm font-medium leading-tight',
          item.is_checked ? 'line-through text-gray-400 dark:text-gray-600' : 'text-gray-900 dark:text-gray-100'
        )}>
          {item.ingredient_name}
        </p>

        {isEditing ? (
          /* Inline edit fields */
          <div className="flex items-center gap-1.5 mt-1.5">
            <input
              ref={editQtyRef}
              className="w-16 px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400"
              placeholder="Qty"
              value={editState?.quantity ?? ''}
              onChange={e => onEditChange({ quantity: e.target.value })}
              onKeyDown={e => { if (e.key === 'Enter') onSaveEdit(); if (e.key === 'Escape') onCancelEdit() }}
            />
            <input
              className="w-20 px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400"
              placeholder="Unit"
              value={editState?.unit ?? ''}
              onChange={e => onEditChange({ unit: e.target.value })}
              onKeyDown={e => { if (e.key === 'Enter') onSaveEdit(); if (e.key === 'Escape') onCancelEdit() }}
            />
            <button onClick={onSaveEdit} className="p-1 rounded text-green-600 hover:bg-green-50">
              <Check size={14} />
            </button>
            <button onClick={onCancelEdit} className="p-1 rounded text-gray-400 hover:bg-gray-100">
              <X size={14} />
            </button>
          </div>
        ) : (
          /* Qty/unit + recipe label */
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
            {(item.quantity || item.unit) && (
              <span className={cn(
                'text-xs',
                item.is_checked ? 'text-gray-400 line-through' : 'text-gray-500'
              )}>
                {[item.quantity, item.unit].filter(Boolean).join(' ')}
              </span>
            )}
            {item.recipeName && item.recipe_id && (
              <Link
                to={`/recipes/${item.recipe_id}`}
                onClick={e => e.stopPropagation()}
                className="inline-flex items-center gap-0.5 text-xs text-gray-400 hover:text-gray-600 hover:underline"
              >
                <BookOpen size={10} />
                {item.recipeName}
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      {!isEditing && (
        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={e => { e.stopPropagation(); onStartEdit() }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            title="Edit quantity"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={e => { e.stopPropagation(); onDelete() }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50"
            title="Delete item"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
