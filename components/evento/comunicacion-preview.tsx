"use client"

import { useState } from "react"
import { FolderOpen } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Vista de ejemplo mientras no exista la columna de comunicaciones en la base:
// el link se guarda solo en el estado del componente, no se persiste.
export function ComunicacionPreview() {
  const [link, setLink] = useState("")
  const href = /^https?:\/\//i.test(link.trim()) ? link.trim() : ""

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Preview · el link no se guarda
        </span>
        <Label htmlFor="preview-carpeta" className="text-sm">
          Link de la carpeta de OneDrive
        </Label>
        <Input
          id="preview-carpeta"
          type="url"
          placeholder="https://fyo-my.sharepoint.com/..."
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        Encontrá todo el material para difundir con tus clientes en esta carpeta.
      </p>

      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 rounded-lg border border-border p-5 transition-colors hover:border-fyo hover:bg-fyo-light/40"
        >
          <FolderOpen className="size-6 text-fyo" />
          <span className="text-sm font-semibold text-foreground">Abrir carpeta</span>
        </a>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-border p-5 opacity-60">
          <FolderOpen className="size-6 text-fyo" />
          <span className="text-sm font-semibold text-foreground">Abrir carpeta</span>
          <span className="text-xs text-muted-foreground">Pegá un link arriba para activarlo</span>
        </div>
      )}
    </div>
  )
}
