import { useState, useRef } from 'react'
import { Link2, Image, FileText, Sparkles, AlertCircle, Upload, X } from 'lucide-react'
import { importFromUrl, importFromImage, importFromPdf } from '@/lib/recipeImport'
import type { ExtractedRecipe } from '@/lib/anthropic'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/utils/cn'

type Tab = 'url' | 'image' | 'pdf'

interface ImportRecipeModalProps {
  onExtracted: (data: ExtractedRecipe) => void
  onClose: () => void
}

const tabs: { id: Tab; label: string; icon: typeof Link2; description: string }[] = [
  { id: 'url', label: 'From URL', icon: Link2, description: 'Paste any recipe website link' },
  { id: 'image', label: 'From Photo', icon: Image, description: 'Upload a photo or screenshot' },
  { id: 'pdf', label: 'From PDF', icon: FileText, description: 'Upload a PDF recipe file' },
]

export function ImportRecipeModal({ onExtracted, onClose }: ImportRecipeModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>('url')
  const [url, setUrl] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)

  const clearError = () => setError(null)

  const handleImageChange = (file: File | null) => {
    setImageFile(file)
    setError(null)
    if (file) {
      const reader = new FileReader()
      reader.onload = e => setImagePreview(e.target?.result as string)
      reader.readAsDataURL(file)
    } else {
      setImagePreview(null)
    }
  }

  const handleExtract = async () => {
    setError(null)
    setLoading(true)
    try {
      let result: ReturnType<typeof importFromUrl> extends Promise<infer T> ? T : never

      if (activeTab === 'url') {
        if (!url.trim()) { setError('Please enter a URL'); setLoading(false); return }
        result = await importFromUrl(url.trim())
      } else if (activeTab === 'image') {
        if (!imageFile) { setError('Please select an image'); setLoading(false); return }
        result = await importFromImage(imageFile)
      } else {
        if (!pdfFile) { setError('Please select a PDF'); setLoading(false); return }
        result = await importFromPdf(pdfFile)
      }

      onExtracted(result)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Extraction failed'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const canExtract =
    (activeTab === 'url' && url.trim().length > 0) ||
    (activeTab === 'image' && imageFile !== null) ||
    (activeTab === 'pdf' && pdfFile !== null)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-gray-100 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gray-900 flex items-center justify-center shrink-0">
              <Sparkles size={17} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">Import Recipe</h2>
              <p className="text-xs text-gray-500 mt-0.5">Extract any recipe automatically</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 -mr-1.5 -mt-0.5 text-gray-400">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-4 pt-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); clearError() }}
              className={cn(
                'flex-1 flex flex-col items-center gap-1 px-3 py-2.5 rounded-lg text-xs font-medium transition-all',
                activeTab === tab.id
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
              )}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-gray-400 text-center mt-2 mb-1 px-6">
          {tabs.find(t => t.id === activeTab)?.description}
        </p>

        {/* Panel content */}
        <div className="px-6 pb-6 pt-3 space-y-4">
          {activeTab === 'url' && (
            <div>
              <label className="label">Recipe URL</label>
              <input
                className="input"
                type="url"
                placeholder="https://www.allrecipes.com/recipe/..."
                value={url}
                onChange={e => { setUrl(e.target.value); clearError() }}
                onKeyDown={e => e.key === 'Enter' && canExtract && handleExtract()}
                autoFocus
              />
              <p className="text-xs text-gray-400 mt-1.5">
                Works with AllRecipes, Food Network, NYT Cooking, Epicurious, and most recipe sites.
              </p>
            </div>
          )}

          {activeTab === 'image' && (
            <div>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={e => handleImageChange(e.target.files?.[0] ?? null)}
              />
              {imagePreview ? (
                <div className="relative rounded-xl overflow-hidden border border-gray-200">
                  <img src={imagePreview} alt="Recipe preview" className="w-full max-h-52 object-cover" />
                  <button
                    onClick={() => { handleImageChange(null); if (imageInputRef.current) imageInputRef.current.value = '' }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-gray-400 hover:text-gray-600 transition-colors"
                >
                  <Upload size={22} />
                  <span className="text-sm font-medium">Click to upload</span>
                  <span className="text-xs">JPG, PNG, GIF, WebP</span>
                </button>
              )}
            </div>
          )}

          {activeTab === 'pdf' && (
            <div>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={e => { setPdfFile(e.target.files?.[0] ?? null); clearError() }}
              />
              <button
                onClick={() => pdfInputRef.current?.click()}
                className={cn(
                  'w-full h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors',
                  pdfFile
                    ? 'border-gray-300 bg-gray-50 text-gray-700'
                    : 'border-gray-200 text-gray-400 hover:border-gray-400 hover:text-gray-600'
                )}
              >
                {pdfFile ? (
                  <>
                    <FileText size={22} className="text-gray-600" />
                    <span className="text-sm font-medium text-gray-700 px-4 text-center truncate max-w-full">
                      {pdfFile.name}
                    </span>
                    <span className="text-xs text-gray-400">Click to change</span>
                  </>
                ) : (
                  <>
                    <Upload size={22} />
                    <span className="text-sm font-medium">Click to upload PDF</span>
                    <span className="text-xs">PDF files only</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-100">
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Loading overlay message */}
          {loading && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
              <Spinner size="sm" />
              <div>
                <p className="text-sm font-medium text-gray-700">Extracting recipe...</p>
                <p className="text-xs text-gray-400">
                  {activeTab === 'url' && 'Fetching page and parsing content'}
                  {activeTab === 'image' && 'Analyzing your image with AI'}
                  {activeTab === 'pdf' && 'Reading PDF and extracting recipe'}
                </p>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 pt-1">
            <button onClick={onClose} disabled={loading} className="btn-secondary flex-1">
              Cancel
            </button>
            <button
              onClick={handleExtract}
              disabled={loading || !canExtract}
              className="btn-primary flex-1"
            >
              {loading ? <Spinner size="sm" /> : <Sparkles size={16} />}
              {loading ? 'Extracting...' : 'Extract Recipe'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
