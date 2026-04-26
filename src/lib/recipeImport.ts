import * as pdfjsLib from 'pdfjs-dist'
import { extractRecipeFromText, extractRecipeFromImage, type ExtractedRecipe } from './anthropic'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

// ── URL import ────────────────────────────────────────────────────────────────

interface SchemaRecipe {
  '@type'?: string | string[]
  name?: string
  description?: string
  recipeIngredient?: string[]
  recipeInstructions?: unknown
  recipeYield?: string | number | string[]
  recipeCategory?: string
  keywords?: string | string[]
  image?: string | { url?: string } | Array<string | { url?: string }>
}

function getImageUrl(image: SchemaRecipe['image']): string {
  if (!image) return ''
  if (typeof image === 'string') return image
  if (Array.isArray(image)) {
    const first = image[0]
    return typeof first === 'string' ? first : (first?.url ?? '')
  }
  return image.url ?? ''
}

function flattenInstructions(instructions: unknown): string[] {
  if (!instructions) return []
  if (typeof instructions === 'string') return [instructions]
  if (Array.isArray(instructions)) {
    return instructions.flatMap(item => {
      if (typeof item === 'string') return [item]
      if (typeof item === 'object' && item !== null) {
        const obj = item as Record<string, unknown>
        if (obj['@type'] === 'HowToSection' && Array.isArray(obj.itemListElement)) {
          return flattenInstructions(obj.itemListElement)
        }
        if (typeof obj.text === 'string') return [obj.text]
      }
      return []
    })
  }
  return []
}

function parseIngredientString(raw: string): { name: string; quantity: string; unit: string } {
  // Match patterns like "2 cups flour", "1/2 tsp salt", "3 large eggs"
  const match = raw.match(/^([\d\s\/¼½¾⅓⅔⅛⅜⅝⅞]+)\s+(cups?|tbsps?|tablespoons?|tsps?|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|liters?|l|pints?|quarts?|gallons?|pieces?|cloves?|slices?|bunches?|cans?|packages?|pkgs?|pinch(?:es)?|dash(?:es)?|handfuls?)\b\s*(.*)/i)
  if (match) {
    return { quantity: match[1].trim(), unit: match[2].trim(), name: match[3].trim() }
  }
  return { quantity: '', unit: '', name: raw }
}

function guessStoreSection(name: string): string {
  const n = name.toLowerCase()
  if (/\b(milk|cream|butter|cheese|yogurt|egg)\b/.test(n)) return 'Dairy'
  if (/\b(chicken|beef|pork|lamb|salmon|tuna|shrimp|bacon|turkey|sausage|meat|fish)\b/.test(n)) return 'Meat'
  if (/\b(flour|sugar|salt|oil|vinegar|soy|baking|pasta|rice|bread crumb|broth|stock|canned|tomato sauce|honey|syrup|spice|herb|pepper|cumin|oregano|paprika|garlic powder|onion powder)\b/.test(n)) return 'Pantry'
  if (/\b(apple|banana|lemon|lime|orange|berry|berries|carrot|celery|onion|garlic|tomato|lettuce|spinach|kale|mushroom|pepper|zucchini|squash|broccoli|cauliflower|potato|herb|cilantro|parsley|basil|mint|ginger|avocado)\b/.test(n)) return 'Produce'
  if (/\b(frozen|ice cream)\b/.test(n)) return 'Frozen'
  if (/\b(bread|roll|bun|tortilla|pita)\b/.test(n)) return 'Bakery'
  if (/\b(juice|soda|water|wine|beer|coffee|tea)\b/.test(n)) return 'Beverages'
  return 'Other'
}

function schemaToExtracted(recipe: SchemaRecipe, sourceUrl: string): ExtractedRecipe {
  const rawIngredients = recipe.recipeIngredient ?? []
  const instructions = flattenInstructions(recipe.recipeInstructions)

  const yieldRaw = recipe.recipeYield
  const servings = Array.isArray(yieldRaw) ? String(yieldRaw[0]) : String(yieldRaw ?? '')

  const keywords = recipe.keywords
  const tags: string[] = Array.isArray(keywords)
    ? keywords
    : typeof keywords === 'string'
      ? keywords.split(',').map(k => k.trim()).filter(Boolean)
      : []

  return {
    title: recipe.name ?? '',
    description: recipe.description ?? '',
    category: recipe.recipeCategory ?? '',
    subcategory: '',
    tags,
    servings,
    ingredients: rawIngredients.map(raw => {
      const parsed = parseIngredientString(raw)
      return { ...parsed, store_section: guessStoreSection(parsed.name) }
    }),
    steps: instructions.map((instruction, idx) => ({ step_number: idx + 1, instruction })),
    noteContent: '',
    source_url: sourceUrl,
    youtube_url: '',
    image_url: getImageUrl(recipe.image),
  }
}

function findRecipeInLd(data: unknown): SchemaRecipe | null {
  if (!data || typeof data !== 'object') return null
  const obj = data as Record<string, unknown>

  const type = obj['@type']
  if (type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'))) {
    return obj as SchemaRecipe
  }
  if (Array.isArray(obj['@graph'])) {
    for (const node of obj['@graph'] as unknown[]) {
      const found = findRecipeInLd(node)
      if (found) return found
    }
  }
  if (Array.isArray(data)) {
    for (const item of data as unknown[]) {
      const found = findRecipeInLd(item)
      if (found) return found
    }
  }
  return null
}

function extractJsonLd(html: string, sourceUrl: string): ExtractedRecipe | null {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]')
    for (const script of scripts) {
      try {
        const data: unknown = JSON.parse(script.textContent ?? '')
        const recipe = findRecipeInLd(data)
        if (recipe) return schemaToExtracted(recipe, sourceUrl)
      } catch {
        // malformed JSON-LD, skip
      }
    }
  } catch {
    // DOMParser failed
  }
  return null
}

function extractReadableText(html: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  // Remove noise elements
  for (const el of doc.querySelectorAll('script,style,nav,header,footer,aside,[class*="ad"],[class*="sidebar"],[class*="comment"],[class*="social"],[class*="share"]')) {
    el.remove()
  }
  return (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 15000)
}

export async function importFromUrl(url: string): Promise<ExtractedRecipe> {
  const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`
  const res = await fetch(proxyUrl)
  if (!res.ok) throw new Error(`Failed to fetch the URL (${res.status})`)
  const json = await res.json() as { contents: string; status: { http_code: number } }
  if (json.status.http_code !== 200) {
    throw new Error(`The page returned HTTP ${json.status.http_code}`)
  }

  const html = json.contents

  // Try JSON-LD first — no API call needed
  const fromSchema = extractJsonLd(html, url)
  if (fromSchema && fromSchema.title && fromSchema.ingredients.length > 0) {
    return fromSchema
  }

  // Fall back to Claude parsing the readable text
  const text = `Source URL: ${url}\n\n${extractReadableText(html)}`
  const extracted = await extractRecipeFromText(text)
  if (!extracted.source_url) extracted.source_url = url
  return extracted
}

// ── Image import ──────────────────────────────────────────────────────────────

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const
type AllowedImageType = typeof ALLOWED_IMAGE_TYPES[number]

export async function importFromImage(file: File): Promise<ExtractedRecipe> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as AllowedImageType)) {
    throw new Error('Unsupported image type. Please use JPEG, PNG, GIF, or WebP.')
  }
  const base64 = await fileToBase64(file)
  return extractRecipeFromImage(base64, file.type as AllowedImageType)
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Strip data:image/...;base64, prefix
      resolve(result.split(',')[1])
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

// ── PDF import ────────────────────────────────────────────────────────────────

export async function importFromPdf(file: File): Promise<ExtractedRecipe> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pages: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const text = content.items
      .map(item => ('str' in item ? item.str : ''))
      .join(' ')
    pages.push(text)
  }
  const fullText = pages.join('\n\n').trim()
  if (!fullText) throw new Error('Could not extract text from this PDF.')
  return extractRecipeFromText(fullText)
}
