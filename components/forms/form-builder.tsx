"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Plus, Trash2, GripVertical, Save, Eye } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { saveCustomTemplate, type FormTemplate } from "@/lib/form-templates"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface FormBuilderProps {
  onSave?: (template: FormTemplate) => void
}

export function FormBuilder({ onSave }: FormBuilderProps) {
  const [templateName, setTemplateName] = useState("")
  const [description, setDescription] = useState("")
  const [entityType, setEntityType] = useState<"vessel" | "cargo" | "approval" | "customs">("vessel")
  const [fields, setFields] = useState<Array<{
    name: string
    label: string
    type: "text" | "number" | "date" | "select" | "textarea"
    required: boolean
    options?: string[]
    placeholder?: string
  }>>([])
  const [previewOpen, setPreviewOpen] = useState(false)
  const { toast } = useToast()

  const addField = () => {
    setFields([
      ...fields,
      {
        name: `field_${fields.length + 1}`,
        label: `Field ${fields.length + 1}`,
        type: "text",
        required: false,
      },
    ])
  }

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index))
  }

  const updateField = (index: number, updates: Partial<typeof fields[0]>) => {
    setFields(fields.map((field, i) => (i === index ? { ...field, ...updates } : field)))
  }

  const handleSave = () => {
    if (!templateName.trim()) {
      toast({
        title: "Error",
        description: "Template name is required",
        variant: "destructive",
      })
      return
    }

    if (fields.length === 0) {
      toast({
        title: "Error",
        description: "At least one field is required",
        variant: "destructive",
      })
      return
    }

    const template = saveCustomTemplate({
      name: templateName,
      description,
      entityType,
      fields,
    })

    toast({
      title: "Template Saved",
      description: `Template "${templateName}" has been saved successfully.`,
    })

    onSave?.(template)

    // Reset form
    setTemplateName("")
    setDescription("")
    setFields([])
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom Form Builder</CardTitle>
        <CardDescription>Create custom form templates for your organization</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="templateName">Template Name</Label>
            <Input
              id="templateName"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="My Custom Template"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entityType">Entity Type</Label>
            <Select value={entityType} onValueChange={(value: any) => setEntityType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vessel">Vessel</SelectItem>
                <SelectItem value="cargo">Cargo</SelectItem>
                <SelectItem value="approval">Approval</SelectItem>
                <SelectItem value="customs">Customs</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 col-span-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe when to use this template..."
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Form Fields</Label>
            <div className="flex gap-2">
              <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Eye className="mr-2 h-4 w-4" />
                    Preview
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Template Preview</DialogTitle>
                    <DialogDescription>Preview of your custom form template</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    {fields.map((field, index) => (
                      <div key={index} className="space-y-2">
                        <Label>
                          {field.label}
                          {field.required && <span className="text-destructive ml-1">*</span>}
                        </Label>
                        {field.type === "select" ? (
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
                            </SelectTrigger>
                            <SelectContent>
                              {field.options?.map((opt) => (
                                <SelectItem key={opt} value={opt}>
                                  {opt}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : field.type === "textarea" ? (
                          <Textarea disabled placeholder={field.placeholder} />
                        ) : (
                          <Input
                            type={field.type}
                            disabled
                            placeholder={field.placeholder}
                          />
                        )}
                        <div className="flex gap-2">
                          <Badge variant="outline">{field.type}</Badge>
                          {field.required && <Badge variant="secondary">Required</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
              <Button onClick={addField} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Field
              </Button>
            </div>
          </div>

          <div className="space-y-3 border rounded-lg p-4">
            {fields.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No fields added yet. Click "Add Field" to get started.</p>
              </div>
            ) : (
              fields.map((field, index) => (
                <Card key={index}>
                  <CardContent className="pt-4">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1 grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs">Field Name</Label>
                            <Input
                              value={field.name}
                              onChange={(e) => updateField(index, { name: e.target.value })}
                              placeholder="field_name"
                              className="h-8"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Label</Label>
                            <Input
                              value={field.label}
                              onChange={(e) => updateField(index, { label: e.target.value })}
                              placeholder="Field Label"
                              className="h-8"
                            />
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeField(index)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label className="text-xs">Type</Label>
                          <Select
                            value={field.type}
                            onValueChange={(value: any) => updateField(index, { type: value })}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="text">Text</SelectItem>
                              <SelectItem value="number">Number</SelectItem>
                              <SelectItem value="date">Date</SelectItem>
                              <SelectItem value="select">Select</SelectItem>
                              <SelectItem value="textarea">Textarea</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">Placeholder</Label>
                          <Input
                            value={field.placeholder || ""}
                            onChange={(e) => updateField(index, { placeholder: e.target.value })}
                            placeholder="Optional"
                            className="h-8"
                          />
                        </div>
                        <div className="flex items-end">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => updateField(index, { required: e.target.checked })}
                              className="rounded"
                            />
                            <span className="text-xs">Required</span>
                          </label>
                        </div>
                      </div>
                      {field.type === "select" && (
                        <div>
                          <Label className="text-xs">Options (comma-separated)</Label>
                          <Input
                            value={field.options?.join(", ") || ""}
                            onChange={(e) =>
                              updateField(index, {
                                options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                              })
                            }
                            placeholder="Option 1, Option 2, Option 3"
                            className="h-8"
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button onClick={handleSave}>
            <Save className="mr-2 h-4 w-4" />
            Save Template
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

