"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Globe, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import { fetchCmsSections, updateCmsSection } from "../services/cmsService";
import type { CmsSectionItem } from "../types";

const SECTION_LABELS: Record<string, string> = {
  hero: "Portada Principal (Hero)",
  story: "Nuestra Historia",
  about_us: "Nosotros",
  experience: "La Experiencia",
  promotions: "Promociones y Combos",
  faq: "Preguntas Frecuentes",
  contact: "Contacto y Libro de Reclamaciones",
};

export function CmsManager() {
  const { can } = useAuth();
  const [sections, setSections] = useState<CmsSectionItem[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [body, setBody] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [extraJson, setExtraJson] = useState("{}");
  const [isPublished, setIsPublished] = useState(true);

  const canView = can("cms.view");
  const canUpdate = can("cms.update");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadSections(): Promise<void> {
      try {
        const response = await fetchCmsSections();
        if (cancelled) {
          return;
        }
        setSections(response.data);
        const first = response.data[0];
        if (first) {
          setSelectedKey(first.section_key);
          setTitle(first.title);
          setSubtitle(first.subtitle ?? "");
          setBody(first.body ?? "");
          setMediaUrl(first.media_url ?? "");
          setExtraJson(JSON.stringify(first.extra_data ?? {}, null, 2));
          setIsPublished(first.is_published);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudieron cargar las secciones web.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSections();

    return () => {
      cancelled = true;
    };
  }, [canView]);

  function selectSection(section: CmsSectionItem): void {
    setSelectedKey(section.section_key);
    setTitle(section.title);
    setSubtitle(section.subtitle ?? "");
    setBody(section.body ?? "");
    setMediaUrl(section.media_url ?? "");
    setExtraJson(JSON.stringify(section.extra_data ?? {}, null, 2));
    setIsPublished(section.is_published);
    setErrorMessage(null);
    setStatusMessage(null);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedKey) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);

    let parsedExtra: Record<string, unknown> = {};
    try {
      const candidate = JSON.parse(extraJson || "{}") as unknown;
      if (
        typeof candidate !== "object" ||
        candidate === null ||
        Array.isArray(candidate)
      ) {
        setErrorMessage("Los datos estructurados deben ser un objeto JSON.");

        return;
      }
      parsedExtra = candidate as Record<string, unknown>;
    } catch {
      setErrorMessage("El JSON de datos adicionales contiene un error de sintaxis.");

      return;
    }

    setSaving(true);
    try {
      const response = await updateCmsSection(selectedKey, {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        body: body.trim() || null,
        media_url: mediaUrl.trim() || null,
        extra_data: parsedExtra,
        is_published: isPublished,
      });

      setSections((prev) =>
        prev.map((item) =>
          item.section_key === selectedKey ? response.data : item,
        ),
      );
      setStatusMessage("Sección publicada y guardada correctamente.");
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible actualizar la sección.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para gestionar el contenido del portal web.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Contenido Web Público (CMS)
        </h1>
        <p className="text-sm text-muted-foreground">
          Edita la historia, nosotros, experiencia, promociones y preguntas
          frecuentes visibles para los clientes.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Cargando secciones del portal...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-1.5 lg:col-span-4">
            {sections.map((section) => (
              <button
                key={section.section_key}
                type="button"
                onClick={() => selectSection(section)}
                className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-3 text-left text-sm transition-colors ${
                  selectedKey === section.section_key
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-accent"
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <Globe className="h-4 w-4 shrink-0" />
                  <span>
                    {SECTION_LABELS[section.section_key] ?? section.section_key}
                  </span>
                </span>
                <span className="text-[11px] opacity-80">
                  {section.is_published ? "Visible" : "Oculta"}
                </span>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card p-6 lg:col-span-8">
            {statusMessage && (
              <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
                {statusMessage}
              </div>
            )}

            {errorMessage && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {errorMessage}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSave(event)}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">
                  {SECTION_LABELS[selectedKey] ?? selectedKey}
                </h2>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={!canUpdate}
                    checked={isPublished}
                    onChange={(event) => setIsPublished(event.target.checked)}
                  />
                  <span>Publicado en el sitio</span>
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Título principal</label>
                <input
                  type="text"
                  required
                  disabled={!canUpdate}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Subtítulo</label>
                <input
                  type="text"
                  disabled={!canUpdate}
                  value={subtitle}
                  onChange={(event) => setSubtitle(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Contenido / Cuerpo</label>
                <textarea
                  rows={4}
                  disabled={!canUpdate}
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">
                  URL de imagen destacada (opcional)
                </label>
                <input
                  type="url"
                  disabled={!canUpdate}
                  value={mediaUrl}
                  onChange={(event) => setMediaUrl(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">
                  Bloques estructurados (JSON: hitos, pilares, FAQ, CTAs)
                </label>
                <textarea
                  rows={7}
                  disabled={!canUpdate}
                  value={extraJson}
                  onChange={(event) => setExtraJson(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs disabled:opacity-60"
                />
              </div>

              {canUpdate && (
                <div className="flex justify-end">
                  <Button type="submit" disabled={saving}>
                    <Save className="mr-1.5 h-4 w-4" />
                    {saving ? "Guardando..." : "Guardar sección"}
                  </Button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
