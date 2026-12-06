"use client";

import { Plus, Trash } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHelp } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_REPLY_VARIANTS } from "@/lib/rules/types";

// See planning/02-design.md#scr-05-post-rule-editor

export function ReplyVariants({
  id,
  value,
  onChange,
  errors,
  groupError,
}: {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
  errors: Record<number, string>;
  groupError?: string;
}) {
  return (
    <div id={id} className="grid gap-2">
      <Label htmlFor={`${id}-0`} required>
        reply variants
      </Label>
      <ul className="grid gap-2">
        {value.map((variant, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: variants are an ordered editable list without ids
          <li key={index} className="grid gap-1">
            <div className="flex items-center gap-2">
              <Input
                id={index === 0 ? `${id}-0` : undefined}
                aria-label={`reply variant ${index + 1}`}
                aria-required
                value={variant}
                aria-invalid={errors[index] ? true : undefined}
                onChange={(event) =>
                  onChange(
                    value.map((item, i) =>
                      i === index ? event.target.value : item,
                    ),
                  )
                }
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`remove reply variant ${index + 1}`}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <Trash size={20} aria-hidden />
              </Button>
            </div>
            {errors[index] ? <FieldError>{errors[index]}</FieldError> : null}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          disabled={value.length >= MAX_REPLY_VARIANTS}
          onClick={() => onChange([...value, ""])}
        >
          <Plus size={20} aria-hidden />
          add reply
        </Button>
        <span className="text-caption text-text-muted">
          {value.length}/{MAX_REPLY_VARIANTS}
        </span>
      </div>
      {groupError ? (
        <FieldError>{groupError}</FieldError>
      ) : (
        <FieldHelp>one is picked at random for each comment</FieldHelp>
      )}
    </div>
  );
}
