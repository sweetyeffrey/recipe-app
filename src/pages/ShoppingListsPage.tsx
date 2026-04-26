import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShoppingCart, Plus, Trash2, Calendar } from 'lucide-react'
import { useShoppingLists, deleteShoppingList } from '@/hooks/useShoppingLists'
import { useAuth } from '@/hooks/useAuth'
import { EmptyState } from '@/components/ui/EmptyState'
import { ShoppingListCardSkeleton } from '@/components/ui/Skeleton'
import { CreateListModal } from '@/components/shopping/CreateListModal'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

export function ShoppingListsPage() {
  const { user } = useAuth()
  const { lists, loading, refetch } = useShoppingLists(user?.id)
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleCreated = async (listId: string) => {
    setShowCreate(false)
    await refetch()
    navigate(`/shopping/${listId}`)
  }

  const handleDelete = async (e: React.MouseEvent, listId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setDeletingId(listId)
    try {
      await deleteShoppingList(listId)
      await refetch()
      toast.success('List deleted')
    } catch {
      toast.error('Failed to delete list')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Shopping Lists</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Loading…</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => <ShoppingListCardSkeleton key={i} />)}
      </div>
    </div>
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Shopping Lists</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {lists.length} list{lists.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={16} />
          New List
        </button>
      </div>

      {lists.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No shopping lists yet"
          description="Create a blank list or build one from your recipe collection."
          action={
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus size={16} />
              Create a List
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {lists.map(list => (
            <Link
              key={list.id}
              to={`/shopping/${list.id}`}
              className="card p-5 flex flex-col gap-4 group hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center shrink-0 group-hover:bg-gray-200 dark:group-hover:bg-gray-600 transition-colors">
                  <ShoppingCart size={18} className="text-gray-600 dark:text-gray-400" />
                </div>
                <button
                  onClick={e => handleDelete(e, list.id)}
                  disabled={deletingId === list.id}
                  className="btn-ghost p-1.5 text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-gray-600 dark:group-hover:text-gray-400 transition-colors">
                  {list.name}
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1">
                  <Calendar size={11} />
                  {new Date(list.created_at).toLocaleDateString(undefined, {
                    month: 'short', day: 'numeric', year: 'numeric'
                  })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showCreate && user && (
        <CreateListModal
          userId={user.id}
          onCreated={handleCreated}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  )
}
