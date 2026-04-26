import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Edit, Trash2, ExternalLink, ShoppingCart,
  Users, Tag, ChevronDown, ChevronUp, PlayCircle, Printer
} from 'lucide-react'
import { useRecipe, deleteRecipe } from '@/hooks/useRecipes'
import { useAuth } from '@/hooks/useAuth'
import { AddToListModal } from '@/components/shopping/AddToListModal'
import { RecipeDetailSkeleton } from '@/components/ui/Skeleton'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/utils/cn'
import toast from 'react-hot-toast'

export function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { recipe, loading } = useRecipe(id)
  const navigate = useNavigate()
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showAddToList, setShowAddToList] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [notesExpanded, setNotesExpanded] = useState(true)

  const handleDelete = async () => {
    if (!id) return
    setDeleting(true)
    try {
      await deleteRecipe(id)
      toast.success('Recipe deleted')
      navigate('/')
    } catch {
      toast.error('Failed to delete recipe')
      setDeleting(false)
    }
  }

  if (loading) return <RecipeDetailSkeleton />
  if (!recipe) return (
    <div className="text-center py-16">
      <p className="text-gray-500 dark:text-gray-400">Recipe not found.</p>
      <Link to="/" className="btn-secondary mt-4 inline-flex">Back to Recipes</Link>
    </div>
  )

  const embedUrl = recipe.youtube_url
    ? recipe.youtube_url.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/')
    : null

  const sectionGroups = recipe.ingredients.reduce<Record<string, typeof recipe.ingredients>>((acc, ing) => {
    const section = ing.store_section || 'Other'
    if (!acc[section]) acc[section] = []
    acc[section].push(ing)
    return acc
  }, {})

  return (
    <div className="max-w-3xl mx-auto">
      {/* Back nav */}
      <div className="flex items-center justify-between mb-6" data-print-hide>
        <button onClick={() => navigate(-1)} className="btn-ghost">
          <ArrowLeft size={18} />
          Back
        </button>
        <div className="flex items-center gap-2">
          {recipe.ingredients.length > 0 && user && (
            <button onClick={() => setShowAddToList(true)} className="btn-secondary">
              <ShoppingCart size={16} />
              <span className="hidden sm:block">Add to List</span>
            </button>
          )}
          <button onClick={() => window.print()} className="btn-secondary">
            <Printer size={16} />
            <span className="hidden sm:block">Print</span>
          </button>
          <Link to={`/recipes/${id}/edit`} className="btn-secondary">
            <Edit size={16} />
            <span className="hidden sm:block">Edit</span>
          </Link>
          <button onClick={() => setShowDeleteModal(true)} className="btn-danger">
            <Trash2 size={16} />
            <span className="hidden sm:block">Delete</span>
          </button>
        </div>
      </div>

      {/* Hero image */}
      {recipe.image_url && (
        <img
          src={recipe.image_url}
          alt={recipe.title}
          className="w-full h-64 sm:h-80 object-cover rounded-2xl mb-6"
        />
      )}

      {/* Title & meta */}
      <div className="mb-6">
        <div className="flex flex-wrap items-start gap-2 mb-2">
          {recipe.category && (
            <span className="badge bg-gray-100 text-gray-600">{recipe.category}</span>
          )}
          {recipe.subcategory && (
            <span className="badge bg-gray-50 text-gray-500">{recipe.subcategory}</span>
          )}
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">{recipe.title}</h1>
        {recipe.description && (
          <p className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">{recipe.description}</p>
        )}

        <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
          {recipe.servings && (
            <span className="flex items-center gap-1.5">
              <Users size={14} className="text-gray-400" />
              {recipe.servings} servings
            </span>
          )}
          {recipe.tags?.length > 0 && (
            <span className="flex items-center gap-1.5 flex-wrap">
              <Tag size={14} className="text-gray-400" />
              {recipe.tags.map(t => (
                <span key={t} className="badge bg-gray-100 text-gray-500">{t}</span>
              ))}
            </span>
          )}
        </div>

        <div className="flex gap-3 mt-3">
          {recipe.source_url && (
            <a href={recipe.source_url} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs">
              <ExternalLink size={14} />
              Source
            </a>
          )}
          {recipe.youtube_url && (
            <a href={recipe.youtube_url} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs text-red-600 hover:bg-red-50">
              <PlayCircle size={14} />
              Watch Video
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Ingredients */}
        {recipe.ingredients.length > 0 && (
          <div className="md:col-span-1">
            <div className="card p-5 sticky top-20">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Ingredients</h2>
              {Object.keys(sectionGroups).length > 1 ? (
                <div className="space-y-4">
                  {Object.entries(sectionGroups).map(([section, ings]) => (
                    <div key={section}>
                      <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">{section}</p>
                      <ul className="space-y-1.5">
                        {ings.map(ing => (
                          <li key={ing.id} className="flex gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <span className="text-gray-400 dark:text-gray-500 shrink-0 w-16 text-right">
                              {ing.quantity} {ing.unit}
                            </span>
                            <span>{ing.name}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {recipe.ingredients.map(ing => (
                    <li key={ing.id} className="flex gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <span className="text-gray-400 dark:text-gray-500 shrink-0 w-16 text-right">
                        {ing.quantity} {ing.unit}
                      </span>
                      <span>{ing.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Steps + rest */}
        <div className={cn(recipe.ingredients.length > 0 ? 'md:col-span-2' : 'md:col-span-3', 'space-y-6')}>
          {/* Steps */}
          {recipe.steps.length > 0 && (
            <div className="card p-5">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Instructions</h2>
              <ol className="space-y-4">
                {recipe.steps.map(step => (
                  <li key={step.id} className="flex gap-4">
                    <span className="w-7 h-7 rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs flex items-center justify-center font-semibold shrink-0 mt-0.5">
                      {step.step_number}
                    </span>
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed pt-1">{step.instruction}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* YouTube embed */}
          {embedUrl && (
            <div className="card overflow-hidden">
              <div className="aspect-video">
                <iframe
                  src={embedUrl}
                  title="Recipe video"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {/* Notes */}
          {recipe.notes.length > 0 && (
            <div className="card p-5">
              <button
                onClick={() => setNotesExpanded(e => !e)}
                className="flex items-center justify-between w-full text-left"
              >
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Notes</h2>
                {notesExpanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
              </button>
              {notesExpanded && (
                <div className="mt-3 space-y-2">
                  {recipe.notes.map(note => (
                    <p key={note.id} className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">
                      {note.content}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete confirm */}
      <Modal open={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Delete Recipe">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-5">
          Are you sure you want to delete <strong>{recipe.title}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-2">
          <button onClick={() => setShowDeleteModal(false)} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger flex-1">
            {deleting ? 'Deleting...' : 'Delete Recipe'}
          </button>
        </div>
      </Modal>

      {/* Add to list modal */}
      {user && (
        <AddToListModal
          open={showAddToList}
          onClose={() => setShowAddToList(false)}
          userId={user.id}
          ingredients={recipe.ingredients}
          recipeId={recipe.id}
          recipeName={recipe.title}
        />
      )}
    </div>
  )
}
