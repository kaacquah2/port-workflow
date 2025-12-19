/**
 * UUID validation utility
 */

/**
 * Check if a string is a valid UUID
 */
export function isValidUUID(str: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(str)
}

/**
 * Convert a reference ID to UUID if possible
 * If it's not a UUID, try to find the actual UUID from the database
 */
export async function resolveReferenceId(
  referenceId: string,
  referenceType: "vessel" | "cargo" | "customs"
): Promise<string | null> {
  // If it's already a valid UUID, return it
  if (isValidUUID(referenceId)) {
    return referenceId
  }

  // Otherwise, try to find the UUID from the database
  const { createClient } = await import("@/lib/supabase/server")
  const supabase = await createClient()

  let tableName: string
  let idColumn: string = "id"
  let searchColumn: string

  switch (referenceType) {
    case "vessel":
      tableName = "vessels"
      searchColumn = "name" // or imo_number, depending on what referenceId represents
      break
    case "cargo":
      tableName = "cargo"
      searchColumn = "id" // Cargo might use text IDs
      break
    case "customs":
      tableName = "customs_entries"
      searchColumn = "declaration_number"
      break
    default:
      return null
  }

  // Try to find by the reference ID as-is first
  const { data, error } = await supabase
    .from(tableName)
    .select(idColumn)
    .or(`${idColumn}.eq.${referenceId},${searchColumn}.eq.${referenceId}`)
    .limit(1)
    .single()

  if (error || !data) {
    return null
  }

  // Type assertion: data is the result of select(idColumn), so it should have the idColumn property
  const result = data as unknown as Record<string, string>
  return result[idColumn] || null
}

