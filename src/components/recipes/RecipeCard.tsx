import { Link } from 'react-router-dom'
import { Users, Tag } from 'lucide-react'
import type { Recipe } from '@/types'
import { cn } from '@/utils/cn'

interface RecipeCardProps {
  recipe: Recipe
}

const categoryColors: Record<string, string> = {
  Breakfast: 'bg-amber-50 text-amber-700',
  Lunch: 'bg-green-50 text-green-700',
  Dinner: 'bg-blue-50 text-blue-700',
  Dessert: 'bg-pink-50 text-pink-700',
  Snack: 'bg-purple-50 text-purple-700',
  Drinks: 'bg-cyan-50 text-cyan-700',
}

export function RecipeCard({ recipe }: RecipeCardProps) {
  const colorClass = recipe.category ? (categoryColors[recipe.category] ?? 'bg-gray-50 text-gray-600') : 'bg-gray-50 text-gray-600'

  return (
    <Link to={`/recipes/${recipe.id}`} className="card block group hover:shadow-md transition-shadow duration-200">
      {recipe.image_url ? (
        <img
          src={recipe.image_url}
          alt={recipe.title}
          className="w-full h-44 object-cover rounded-t-xl"
        />
      ) : (
        <div className="w-full h-44 rounded-t-xl bg-gradient-to-br from-gray-100 dark:from-gray-800 to-gray-200 dark:to-gray-700 flex items-center justify-center">
          <span className="text-4xl">🍽️</span>
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="font-semibold text-gray-900 text-sm leading-snug group-hover:text-gray-600 transition-colors line-clamp-2">
            {recipe.title}
          </h3>
          {recipe.category && (
            <span className={cn('badge shrink-0', colorClass)}>
              {recipe.category}
            </span>
          )}
        </div>

        {recipe.description && (
          <p className="text-xs text-gray-500 line-clamp-2 mb-2">{recipe.description}</p>
        )}

        <div className="flex items-center gap-3 text-xs text-gray-400">
          {recipe.servings && (
            <span className="flex items-center gap-1">
              <Users size={12} />
              {recipe.servings}
            </span>
          )}
          {recipe.tags && recipe.tags.length > 0 && (
            <span className="flex items-center gap-1 truncate">
              <Tag size={12} />
              {recipe.tags.slice(0, 2).join(', ')}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
