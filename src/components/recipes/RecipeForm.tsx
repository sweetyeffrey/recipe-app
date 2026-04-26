import { useState } from 'react'
import { Plus, Trash2, GripVertical, Sparkles, AlertTriangle } from 'lucide-react'
import type { RecipeWithDetails, Ingredient, Step } from '@/types'
import type { ExtractedRecipe } from '@/lib/anthropic'
import { cn } from '@/utils/cn'

const CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Drinks', 'Other']
const STORE_SECTIONS = ['Produce', 'Dairy', 'Meat', 'Bakery', 'Frozen', 'Pantry', 'Beverages', 'Other']
const UNITS = ['cup', 'tbsp', 'tsp', 'oz', 'lb', 'g', 'kg', 'ml', 'L', 'piece', 'clove', 'slice', 'bunch', '']

export interface RecipeFormData {
  title: string
  description: string
  category: string
  subcategory: string
  tags: string[]
  servings: string
  youtube_url: string
  source_url: string
  image_url: string
  ingredients: Omit<Ingredient, 'id' | 'recipe_id'>[]
  steps: Omit<Step, 'id' | 'recipe_id'>[]
  noteContent: string
}

interface RecipeFormProps {
  initial?: RecipeWithDetails
  prefill?: ExtractedRecipe
  onSubmit: (data: RecipeFormData) => Promise<void>
  submitting: boolean
}

function emptyIngredient(): Omit<Ingredient, 'id' | 'recipe_id'> {
  return { name: '', quantity: '', unit: '', store_section: '' }
}

function emptyStep(step_number: number): Omit<Step, 'id' | 'recipe_id'> {
  return { step_number, instruction: '' }
}

export function RecipeForm({ initial, prefill, onSubmit, submitting }: RecipeFormProps) {
  const imported = !!prefill

  const [title, setTitle] = useState(prefill?.title ?? initial?.title ?? '')
  const [description, setDescription] = useState(prefill?.description ?? initial?.description ?? '')
  const [category, setCategory] = useState(prefill?.category ?? initial?.category ?? '')
  const [subcategory, setSubcategory] = useState(prefill?.subcategory ?? initial?.subcategory ?? '')
  const [tagsInput, setTagsInput] = useState(
    prefill ? prefill.tags.join(', ') : (initial?.tags ?? []).join(', ')
  )
  const [servings, setServings] = useState(prefill?.servings ?? String(initial?.servings ?? ''))
  const [youtube_url, setYoutubeUrl] = useState(prefill?.youtube_url ?? initial?.youtube_url ?? '')
  const [source_url, setSourceUrl] = useState(prefill?.source_url ?? initial?.source_url ?? '')
  const [image_url, setImageUrl] = useState(prefill?.image_url ?? initial?.image_url ?? '')
  const [ingredients, setIngredients] = useState<Omit<Ingredient, 'id' | 'recipe_id'>[]>(
    prefill?.ingredients.length
      ? prefill.ingredients
      : initial?.ingredients.length
        ? initial.ingredients.map(i => ({
            name: i.name, quantity: i.quantity ?? '', unit: i.unit ?? '', store_section: i.store_section ?? ''
          }))
        : [emptyIngredient()]
  )
  const [steps, setSteps] = useState<Omit<Step, 'id' | 'recipe_id'>[]>(
    prefill?.steps.length
      ? prefill.steps
      : initial?.steps.length
        ? initial.steps.map(s => ({ step_number: s.step_number, instruction: s.instruction }))
        : [emptyStep(1)]
  )
  const [noteContent, setNoteContent] = useState(
    prefill?.noteContent ?? initial?.notes[0]?.content ?? ''
  )

  // Fields that were attempted during import but came back empty
  const missingFields = imported ? {
    title: !title,
    description: !description,
    ingredients: ingredients.length === 0 || (ingredients.length === 1 && !ingredients[0].name),
    steps: steps.length === 0 || (steps.length === 1 && !steps[0].instruction),
  } : {}

  const hasMissing = Object.values(missingFields).some(Boolean)

  function importFieldClass(missing: boolean | undefined) {
    return missing ? 'ring-2 ring-amber-300 border-amber-300' : ''
  }

  const updateIngredient = (idx: number, field: keyof Omit<Ingredient, 'id' | 'recipe_id'>, value: string) => {
    setIngredients(prev => prev.map((ing, i) => i === idx ? { ...ing, [field]: value } : ing))
  }

  const addIngredient = () => setIngredients(prev => [...prev, emptyIngredient()])

  const removeIngredient = (idx: number) => {
    if (ingredients.length === 1) return
    setIngredients(prev => prev.filter((_, i) => i !== idx))
  }

  const updateStep = (idx: number, value: string) => {
    setSteps(prev => prev.map((s, i) => i === idx ? { ...s, instruction: value } : s))
  }

  const addStep = () => setSteps(prev => [...prev, emptyStep(prev.length + 1)])

  const removeStep = (idx: number) => {
    if (steps.length === 1) return
    setSteps(prev => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step_number: i + 1 })))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSubmit({
      title,
      description,
      category,
      subcategory,
      tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
      servings,
      youtube_url,
      source_url,
      image_url,
      ingredients: ingredients.filter(i => i.name.trim()),
      steps: steps.filter(s => s.instruction.trim()).map((s, i) => ({ ...s, step_number: i + 1 })),
      noteContent,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Import banner */}
      {imported && (
        <div className={cn(
          'flex items-start gap-3 p-4 rounded-xl border',
          hasMissing
            ? 'bg-amber-50 border-amber-200'
            : 'bg-green-50 border-green-200'
        )}>
          <div className={cn(
            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
            hasMissing ? 'bg-amber-100' : 'bg-green-100'
          )}>
            {hasMissing
              ? <AlertTriangle size={16} className="text-amber-600" />
              : <Sparkles size={16} className="text-green-600" />
            }
          </div>
          <div>
            <p className={cn('text-sm font-medium', hasMissing ? 'text-amber-800' : 'text-green-800')}>
              {hasMissing ? 'Recipe imported — a few fields need your attention' : 'Recipe imported successfully!'}
            </p>
            <p className={cn('text-xs mt-0.5', hasMissing ? 'text-amber-600' : 'text-green-600')}>
              {hasMissing
                ? 'Fields highlighted in yellow couldn\'t be detected. Please fill them in before saving.'
                : 'All fields were extracted. Review and save when ready.'}
            </p>
          </div>
        </div>
      )}

      {/* Basic info */}
      <section className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Basic Info</h2>
        <div>
          <label className="label">Title *</label>
          <input
            className={cn('input', importFieldClass(missingFields.title as boolean | undefined))}
            placeholder="e.g. Grandma's Spaghetti"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            className={cn('textarea', importFieldClass(missingFields.description as boolean | undefined))}
            rows={3}
            placeholder="A short description..."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Category</label>
            <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">Select...</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Subcategory</label>
            <input
              className="input"
              placeholder="e.g. Italian, Vegetarian"
              value={subcategory}
              onChange={e => setSubcategory(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Servings</label>
            <input
              className="input"
              type="number"
              min="1"
              placeholder="4"
              value={servings}
              onChange={e => setServings(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Tags (comma-separated)</label>
            <input
              className="input"
              placeholder="quick, family, pasta"
              value={tagsInput}
              onChange={e => setTagsInput(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Media */}
      <section className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Media & Sources</h2>
        <div>
          <label className="label">Image URL</label>
          <input
            className="input"
            type="url"
            placeholder="https://..."
            value={image_url}
            onChange={e => setImageUrl(e.target.value)}
          />
        </div>
        <div>
          <label className="label">YouTube URL</label>
          <input
            className="input"
            type="url"
            placeholder="https://youtube.com/..."
            value={youtube_url}
            onChange={e => setYoutubeUrl(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Source URL</label>
          <input
            className="input"
            type="url"
            placeholder="https://..."
            value={source_url}
            onChange={e => setSourceUrl(e.target.value)}
          />
        </div>
      </section>

      {/* Ingredients */}
      <section className={cn('card p-6 space-y-4', imported && missingFields.ingredients && 'ring-2 ring-amber-200')}>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-gray-900">Ingredients</h2>
          {imported && missingFields.ingredients && (
            <span className="badge bg-amber-100 text-amber-700 gap-1">
              <AlertTriangle size={11} /> Not detected
            </span>
          )}
        </div>
        <div className="space-y-3">
          {ingredients.map((ing, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-12 sm:col-span-4">
                <input
                  className="input"
                  placeholder="Ingredient name"
                  value={ing.name}
                  onChange={e => updateIngredient(idx, 'name', e.target.value)}
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <input
                  className="input"
                  placeholder="Qty"
                  value={ing.quantity ?? ''}
                  onChange={e => updateIngredient(idx, 'quantity', e.target.value)}
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <select
                  className="input"
                  value={ing.unit ?? ''}
                  onChange={e => updateIngredient(idx, 'unit', e.target.value)}
                >
                  <option value="">Unit</option>
                  {UNITS.filter(u => u).map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div className="col-span-3 sm:col-span-3">
                <select
                  className="input"
                  value={ing.store_section ?? ''}
                  onChange={e => updateIngredient(idx, 'store_section', e.target.value)}
                >
                  <option value="">Section</option>
                  {STORE_SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="col-span-1 flex justify-end pt-1.5">
                <button
                  type="button"
                  onClick={() => removeIngredient(idx)}
                  className="btn-ghost p-1.5 text-gray-400 hover:text-red-500"
                  disabled={ingredients.length === 1}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addIngredient} className="btn-secondary w-full">
          <Plus size={16} />
          Add Ingredient
        </button>
      </section>

      {/* Steps */}
      <section className={cn('card p-6 space-y-4', imported && missingFields.steps && 'ring-2 ring-amber-200')}>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-gray-900">Instructions</h2>
          {imported && missingFields.steps && (
            <span className="badge bg-amber-100 text-amber-700 gap-1">
              <AlertTriangle size={11} /> Not detected
            </span>
          )}
        </div>
        <div className="space-y-3">
          {steps.map((step, idx) => (
            <div key={idx} className="flex gap-3 items-start">
              <div className="flex items-center gap-2 shrink-0 pt-2">
                <GripVertical size={16} className="text-gray-300" />
                <span className="w-6 h-6 rounded-full bg-gray-900 text-white text-xs flex items-center justify-center font-medium shrink-0">
                  {idx + 1}
                </span>
              </div>
              <textarea
                className="textarea flex-1"
                rows={2}
                placeholder={`Step ${idx + 1} instructions...`}
                value={step.instruction}
                onChange={e => updateStep(idx, e.target.value)}
              />
              <button
                type="button"
                onClick={() => removeStep(idx)}
                className="btn-ghost p-1.5 text-gray-400 hover:text-red-500 mt-1.5 shrink-0"
                disabled={steps.length === 1}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addStep} className="btn-secondary w-full">
          <Plus size={16} />
          Add Step
        </button>
      </section>

      {/* Notes */}
      <section className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Notes</h2>
        <textarea
          className="textarea"
          rows={4}
          placeholder="Any tips, variations, or notes..."
          value={noteContent}
          onChange={e => setNoteContent(e.target.value)}
        />
      </section>

      <div className="flex justify-end gap-3">
        <button type="submit" disabled={submitting || !title.trim()} className="btn-primary min-w-[120px]">
          {submitting ? 'Saving...' : initial ? 'Update Recipe' : 'Save Recipe'}
        </button>
      </div>
    </form>
  )
}
