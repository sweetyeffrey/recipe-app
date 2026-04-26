import Anthropic from '@anthropic-ai/sdk'

function getClient() {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined
  if (!apiKey) {
    throw new Error('VITE_ANTHROPIC_API_KEY is not set. Add it to your .env file.')
  }
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
}

const EXTRACTION_SYSTEM_PROMPT = `You are a recipe extraction assistant. Extract recipe data from the provided content and return ONLY a valid JSON object — no markdown fences, no explanation, just raw JSON.

Return exactly this structure:
{
  "title": "Recipe Title",
  "description": "Brief description of the dish",
  "category": "Dinner",
  "subcategory": "",
  "tags": ["tag1", "tag2"],
  "servings": "4",
  "ingredients": [
    { "name": "flour", "quantity": "2", "unit": "cups", "store_section": "Pantry" }
  ],
  "steps": [
    { "step_number": 1, "instruction": "Full step description" }
  ],
  "noteContent": "Tips, variations, or important notes",
  "source_url": "",
  "youtube_url": "",
  "image_url": ""
}

Rules:
- category must be one of: Breakfast, Lunch, Dinner, Dessert, Snack, Drinks, Other
- store_section must be one of: Produce, Dairy, Meat, Bakery, Frozen, Pantry, Beverages, Other
- servings is a string like "4" or "6-8"
- Extract EVERY ingredient and EVERY step — never summarize or skip any
- For unavailable optional fields use "" or []
- Return raw JSON only`

export interface ExtractedRecipe {
  title: string
  description: string
  category: string
  subcategory: string
  tags: string[]
  servings: string
  ingredients: Array<{ name: string; quantity: string; unit: string; store_section: string }>
  steps: Array<{ step_number: number; instruction: string }>
  noteContent: string
  source_url: string
  youtube_url: string
  image_url: string
}

function parseRecipeJson(text: string): ExtractedRecipe {
  const cleaned = text.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
  const data = JSON.parse(cleaned) as Record<string, unknown>
  return {
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    category: String(data.category ?? ''),
    subcategory: String(data.subcategory ?? ''),
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    servings: String(data.servings ?? ''),
    ingredients: Array.isArray(data.ingredients)
      ? (data.ingredients as Record<string, string>[]).map(i => ({
          name: String(i.name ?? ''),
          quantity: String(i.quantity ?? ''),
          unit: String(i.unit ?? ''),
          store_section: String(i.store_section ?? ''),
        }))
      : [],
    steps: Array.isArray(data.steps)
      ? (data.steps as Record<string, unknown>[]).map((s, idx) => ({
          step_number: Number(s.step_number ?? idx + 1),
          instruction: String(s.instruction ?? ''),
        }))
      : [],
    noteContent: String(data.noteContent ?? ''),
    source_url: String(data.source_url ?? ''),
    youtube_url: String(data.youtube_url ?? ''),
    image_url: String(data.image_url ?? ''),
  }
}

export async function extractRecipeFromText(text: string): Promise<ExtractedRecipe> {
  const client = getClient()
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: EXTRACTION_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: `Extract the recipe from this content:\n\n${text}` }],
  })
  const content = msg.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude')
  return parseRecipeJson(content.text)
}

export async function extractRecipeFromImage(
  base64: string,
  mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'
): Promise<ExtractedRecipe> {
  const client = getClient()
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: EXTRACTION_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
        { type: 'text', text: 'Extract the complete recipe from this image. Return only the JSON object.' },
      ],
    }],
  })
  const content = msg.content[0]
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude')
  return parseRecipeJson(content.text)
}
