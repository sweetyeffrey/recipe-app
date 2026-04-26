import { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { RecipeForm, type RecipeFormData } from '@/components/recipes/RecipeForm'
import { ImportRecipeModal } from '@/components/recipes/ImportRecipeModal'
import { saveRecipe } from '@/hooks/useRecipes'
import { useAuth } from '@/hooks/useAuth'
import type { ExtractedRecipe } from '@/lib/anthropic'
import toast from 'react-hot-toast'

export function RecipeNewPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [showImport, setShowImport] = useState(false)
  // Read prefill data passed via navigation state (from ImportRecipeModal on RecipesPage)
  // or set directly when Import is triggered from this page
  const [prefill, setPrefill] = useState<ExtractedRecipe | null>(
    (location.state as { prefill?: ExtractedRecipe } | null)?.prefill ?? null
  )

  const handleSubmit = async (data: RecipeFormData) => {
    if (!user) return
    setSubmitting(true)
    try {
      const result = await saveRecipe(
        user.id,
        {
          title: data.title,
          description: data.description || null,
          category: data.category || null,
          subcategory: data.subcategory || null,
          tags: data.tags,
          servings: data.servings ? parseInt(data.servings) : null,
          youtube_url: data.youtube_url || null,
          source_url: data.source_url || null,
          image_url: data.image_url || null,
        },
        data.ingredients,
        data.steps,
        data.noteContent
      )
      if (result) {
        toast.success('Recipe saved!')
        navigate(`/recipes/${result.id}`)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleExtracted = (data: ExtractedRecipe) => {
    setShowImport(false)
    setPrefill(data)
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="btn-ghost">
            <ArrowLeft size={18} />
            Back
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">New Recipe</h1>
        </div>
        <button onClick={() => setShowImport(true)} className="btn-secondary">
          <Sparkles size={16} />
          Import Recipe
        </button>
      </div>

      {/* key forces remount (and fresh state) when prefill data arrives */}
      <RecipeForm
        key={prefill ? 'prefilled' : 'empty'}
        prefill={prefill ?? undefined}
        onSubmit={handleSubmit}
        submitting={submitting}
      />

      {showImport && (
        <ImportRecipeModal
          onExtracted={handleExtracted}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  )
}
