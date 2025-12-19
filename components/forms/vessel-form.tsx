"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { vesselSchema, type VesselFormData } from "@/lib/validations/form-schemas"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { useFormDraft } from "@/lib/hooks/use-form-draft"
import { useEffect } from "react"
import { Loader2, Save } from "lucide-react"

interface VesselFormProps {
  initialData?: Partial<VesselFormData>
  onSubmit: (data: VesselFormData) => Promise<void>
  onCancel?: () => void
  isEditing?: boolean
  enableDraft?: boolean
}

export function VesselForm({
  initialData,
  onSubmit,
  onCancel,
  isEditing = false,
  enableDraft = true,
}: VesselFormProps) {
  const formId = initialData ? "edit" : "new"
  const { draft, hasDraft, saveDraft, loadDraft, clearDraft } = useFormDraft<VesselFormData>(
    "vessel",
    isEditing ? initialData?.imoNumber : undefined
  )

  const form = useForm<VesselFormData>({
    resolver: zodResolver(vesselSchema),
    defaultValues: initialData || draft || {
      name: "",
      imoNumber: "",
      flag: "",
      type: "Container",
      arrivalDate: "",
      eta: "",
    },
    mode: "onChange", // Real-time validation
  })

  // Load draft on mount
  useEffect(() => {
    if (!initialData && enableDraft) {
      const savedDraft = loadDraft()
      if (savedDraft) {
        Object.keys(savedDraft).forEach((key) => {
          const formKey = key as keyof VesselFormData
          if (formKey in savedDraft) {
            form.setValue(formKey, savedDraft[formKey] as any)
          }
        })
      }
    }
  }, [initialData, enableDraft])

  // Auto-save draft
  useEffect(() => {
    if (!enableDraft || isEditing) return

    const subscription = form.watch((value) => {
      const timeoutId = setTimeout(() => {
        saveDraft(value as VesselFormData)
      }, 1000) // Debounce 1 second

      return () => clearTimeout(timeoutId)
    })

    return () => subscription.unsubscribe()
  }, [form.watch, enableDraft, isEditing])

  const handleSubmit = async (data: VesselFormData) => {
    try {
      await onSubmit(data)
      if (enableDraft && !isEditing) {
        clearDraft()
      }
    } catch (error) {
      console.error("Form submission error:", error)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        {hasDraft && !isEditing && (
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md p-3 text-sm text-blue-800 dark:text-blue-200">
            <p>You have a saved draft. Your changes are being auto-saved.</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vessel Name</FormLabel>
                <FormControl>
                  <Input placeholder="MV Ocean Voyager" {...field} />
                </FormControl>
                <FormDescription>Official vessel name</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="imoNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>IMO Number</FormLabel>
                <FormControl>
                  <Input placeholder="9234567" {...field} />
                </FormControl>
                <FormDescription>International Maritime Organization number</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="flag"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Flag</FormLabel>
                <FormControl>
                  <Input placeholder="Liberia" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vessel Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Container">Container</SelectItem>
                    <SelectItem value="Bulk Carrier">Bulk Carrier</SelectItem>
                    <SelectItem value="Tanker">Tanker</SelectItem>
                    <SelectItem value="General Cargo">General Cargo</SelectItem>
                    <SelectItem value="RoRo">RoRo</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="arrivalDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Arrival Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="eta"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ETA</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isEditing ? "Updating..." : "Registering..."}
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {isEditing ? "Update Vessel" : "Register Vessel"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}

