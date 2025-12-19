import { useState, useEffect } from "react"

export interface FormDraft {
  id: string
  formType: string
  data: Record<string, any>
  savedAt: string
}

const DRAFT_STORAGE_PREFIX = "form_draft_"

export function useFormDraft<T extends Record<string, any>>(
  formType: string,
  formId?: string
) {
  const draftKey = formId 
    ? `${DRAFT_STORAGE_PREFIX}${formType}_${formId}`
    : `${DRAFT_STORAGE_PREFIX}${formType}_new`

  const [draft, setDraft] = useState<T | null>(null)
  const [hasDraft, setHasDraft] = useState(false)

  // Load draft on mount
  useEffect(() => {
    const saved = localStorage.getItem(draftKey)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setDraft(parsed.data)
        setHasDraft(true)
      } catch (e) {
        console.error("Failed to parse draft:", e)
      }
    }
  }, [draftKey])

  const saveDraft = (data: T) => {
    const draftData: FormDraft = {
      id: formId || "new",
      formType,
      data,
      savedAt: new Date().toISOString(),
    }
    localStorage.setItem(draftKey, JSON.stringify(draftData))
    setDraft(data)
    setHasDraft(true)
  }

  const loadDraft = (): T | null => {
    const saved = localStorage.getItem(draftKey)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        return parsed.data as T
      } catch (e) {
        console.error("Failed to parse draft:", e)
      }
    }
    return null
  }

  const clearDraft = () => {
    localStorage.removeItem(draftKey)
    setDraft(null)
    setHasDraft(false)
  }

  return {
    draft,
    hasDraft,
    saveDraft,
    loadDraft,
    clearDraft,
  }
}

