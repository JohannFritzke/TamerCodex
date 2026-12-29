"use client"

import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export interface Option {
  value: string | null
  label: string
}

/** Labeled single select. A `null` option works as "any / all". 44px tall to the touch below lg. */
export function SimpleSelect({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  options: Option[]
  value: string | null
  onChange: (value: string | null) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={options} value={value} onValueChange={(v) => onChange((v as string | null) ?? null)}>
        <SelectTrigger id={id} className="w-full max-lg:data-[size=default]:h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((o) => (
              <SelectItem key={o.value ?? "__all"} value={o.value} className="max-lg:min-h-10 max-lg:text-sm">
                {o.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}
