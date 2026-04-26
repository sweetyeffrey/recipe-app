import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { RecipeForm, type RecipeFormData } from '@/components/recipes/RecipeForm'
import { useRecipe, saveRecipe } from '@/hooks/useRecipes'
import { useAuth } from '@/hooks/useAuth'
import { FullPageSpinner } from '@/components/ui/Spinner'
import toast from 'react-hot-toast'

export function RecipeEditPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { recipe, loading } = useRecipe(id)
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (data: RecipeFormData) => {
    if (!user || !id) return
    setSubmitting(true)
    try {
      await saveRecipe(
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
        data.noteContent,
        id
      )
      toast.success('Recipe updated!')
      navigate(`/recipes/${id}`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <FullPageSpinner />
  if (!recipe) return (
    <div className="text-center py-16">
      <p className="text-gray-500">Recipe not found.</p>
      <Link to="/" className="btn-secondary mt-4 inline-flex">Back to Recipes</Link>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link to={`/recipes/${id}`} className="btn-ghost">
          <ArrowLeft size={18} />
          Back
        </Link>
        <h1 className="text-2xl font-semibold text-gray-900">Edit Recipe</h1>
      </div>
      <RecipeForm initial={recipe} onSubmit={handleSubmit} submitting={submitting} />
    </div>
  )
}
