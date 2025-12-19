"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { cargoSchema, type CargoFormData } from "@/lib/validations/form-schemas"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { useFormDraft } from "@/lib/hooks/use-form-draft"
import { useEffect, useState } from "react"
import { Loader2, Save } from "lucide-react"
import type { Vessel } from "@/lib/types"

interface CargoFormProps {
  initialData?: Partial<CargoFormData>
  vessels: Vessel[]
  onSubmit: (data: CargoFormData) => Promise<void>
  onCancel?: () => void
  isEditing?: boolean
  enableDraft?: boolean
}

export function CargoForm({
  initialData,
  vessels,
  onSubmit,
  onCancel,
  isEditing = false,
  enableDraft = true,
}: CargoFormProps) {
  const { draft, hasDraft, saveDraft, loadDraft, clearDraft } = useFormDraft<CargoFormData>(
    "cargo",
    isEditing ? initialData?.vesselId : undefined
  )

  const form = useForm<CargoFormData>({
    resolver: zodResolver(cargoSchema),
    defaultValues: initialData || draft || {
      vesselId: "",
      description: "",
      type: "container",
      weight: 0,
      containerCount: undefined,
      shipper: "",
      consignee: "",
    },
    mode: "onChange",
  })

  useEffect(() => {
    if (!initialData && enableDraft) {
      const savedDraft = loadDraft()
      if (savedDraft) {
        Object.keys(savedDraft).forEach((key) => {
          const formKey = key as keyof CargoFormData
          if (formKey in savedDraft) {
            form.setValue(formKey, savedDraft[formKey] as any)
          }
        })
      }
    }
  }, [initialData, enableDraft])

  useEffect(() => {
    if (!enableDraft || isEditing) return

    const subscription = form.watch((value) => {
      const timeoutId = setTimeout(() => {
        saveDraft(value as CargoFormData)
      }, 1000)

      return () => clearTimeout(timeoutId)
    })

    return () => subscription.unsubscribe()
  }, [form.watch, enableDraft, isEditing])

  const handleSubmit = async (data: CargoFormData) => {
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
            name="vesselId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vessel</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select vessel" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {vessels.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name} ({v.imoNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cargo Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="container">Container</SelectItem>
                    <SelectItem value="bulk">Bulk</SelectItem>
                    <SelectItem value="break_bulk">Break Bulk</SelectItem>
                    <SelectItem value="liquid">Liquid</SelectItem>
                    <SelectItem value="general">General Cargo</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Electronics, Machinery" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="weight"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Weight (kg)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0"
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="containerCount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Container Count</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="0"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                    value={field.value || ""}
                  />
                </FormControl>
                <FormDescription>Leave empty for bulk cargo</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="shipper"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Shipper</FormLabel>
                <FormControl>
                  <Input placeholder="Shipper name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="consignee"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Consignee</FormLabel>
                <FormControl>
                  <Input placeholder="Consignee name" {...field} />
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
                {isEditing ? "Updating..." : "Submitting..."}
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {isEditing ? "Update Cargo" : "Submit Cargo"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}

