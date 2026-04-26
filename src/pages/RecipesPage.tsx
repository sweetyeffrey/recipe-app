import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PlusCircle, Search, SlidersHorizontal, BookOpen, Sparkles } from 'lucide-react'
import { useRecipes } from '@/hooks/useRecipes'
import { useAuth } from '@/hooks/useAuth'
import { RecipeCard } from '@/components/recipes/RecipeCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { RecipeCardSkeleton } from '@/components/ui/Skeleton'
import { ImportRecipeModal } from '@/components/recipes/ImportRecipeModal'
import type { Recipe } from '@/types'
import type { ExtractedRecipe } from '@/lib/anthropic'

const CATEGORIES = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Drinks', 'Other']

export function RecipesPage() {
  const { user } = useAuth()
  const { recipes, loading } = useRecipes(user?.id)
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showImport, setShowImport] = useState(false)

  const filtered = useMemo(() => {
    let result: Recipe[] = recipes
    if (category !== 'All') {
      result = result.filter(r => r.category === category)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.tags?.some(t => t.toLowerCase().includes(q))
      )
    }
    return result
  }, [recipes, search, category])

  const handleExtracted = (data: ExtractedRecipe) => {
    setShowImport(false)
    navigate('/recipes/new', { state: { prefill: data } })
  }

  if (loading) return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Recipes</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Loading…</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <RecipeCardSkeleton key={i} />)}
      </div>
    </div>
  )

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Recipes</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{recipes.length} recipe{recipes.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImport(true)}
            className="btn-secondary flex-1 sm:flex-none"
          >
            <Sparkles size={16} />
            Import Recipe
          </button>
          <Link to="/recipes/new" className="btn-primary flex-1 sm:flex-none">
            <PlusCircle size={16} />
            New Recipe
          </Link>
        </div>
      </div>

      {/* Import callout — shown when no recipes yet */}
      {recipes.length === 0 && (
        <div className="card p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
            <Sparkles size={18} className="text-gray-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">Import recipes automatically</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Paste a link, upload a photo, or drop a PDF — we'll extract the ingredients and steps for you.
            </p>
          </div>
          <button onClick={() => setShowImport(true)} className="btn-primary shrink-0 w-full sm:w-auto">
            <Sparkles size={16} />
            Import Recipe
          </button>
        </div>
      )}

      {/* Search & filter */}
      {recipes.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Search recipes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <SlidersHorizontal size={16} className="text-gray-400 shrink-0" />
            <div className="flex gap-1.5">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    category === cat
                      ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        recipes.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No recipes yet"
            description="Import from a URL, photo, or PDF — or add one manually."
            action={
              <div className="flex flex-col sm:flex-row gap-2">
                <button onClick={() => setShowImport(true)} className="btn-primary">
                  <Sparkles size={16} />
                  Import Recipe
                </button>
                <Link to="/recipes/new" className="btn-secondary">
                  <PlusCircle size={16} />
                  Add Manually
                </Link>
              </div>
            }
          />
        ) : (
          <EmptyState
            icon={Search}
            title="No matches found"
            description="Try adjusting your search or filter."
          />
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(recipe => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}

      {showImport && (
        <ImportRecipeModal
          onExtracted={handleExtracted}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  )
}
