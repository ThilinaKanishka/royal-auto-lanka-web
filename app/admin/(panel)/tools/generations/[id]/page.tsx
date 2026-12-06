import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getGenerationAdmin } from "@/lib/admin/specs";
import { isUuid } from "@/lib/admin/forms";
import { GRADE_FIELDS, type DataStatus } from "@/lib/specs";
import { toLocalizedList } from "@/lib/data/specs";
import { GenerationForm } from "@/components/admin/specs/SpecForms";
import { DeleteSpecButton, StatusControl } from "@/components/admin/specs/SpecControls";
import GradeSpecsGrid from "@/components/admin/specs/GradeSpecsGrid";
import FeatureGridEditor from "@/components/admin/specs/FeatureGridEditor";
import SpecImageManager from "@/components/admin/specs/SpecImageManager";
import { Notice, Section } from "@/components/admin/ui";
import { IconExternal } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Edit generation" };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export default async function EditGenerationPage({ params, searchParams }: PageProps<"/admin/tools/generations/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  if (!isUuid(id)) notFound();
  const d = await getGenerationAdmin(id);
  if (!d) notFound();
  const g = d.generation;
  const live = d.model.data_status === "published" && g.data_status === "published" && d.grades.some((x) => x.data_status === "published");
  const gridKey = d.grades.map((x) => `${x.id}:${x.name}:${x.data_status}`).join();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/admin/tools/models/${d.model.id}`} className="text-sm text-mist hover:text-cream">
            ← {d.brand} {d.model.name}
          </Link>
          <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">{d.title}</h1>
          {d.model.data_status !== "published" && (
            <p className="mt-1 text-xs text-amber-200">
              The model {d.brand} {d.model.name} is not published yet, so nothing of it shows on the website.
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusControl kind="generation" id={g.id} status={g.data_status} withGrades />
          {live && (
            <a href={`/en/tools/grade-comparison/${g.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm text-mist hover:text-cream">
              <IconExternal width={15} height={15} /> View on website
            </a>
          )}
        </div>
      </div>
      {saved && <Notice>Generation saved.</Notice>}

      <nav className="flex gap-2 overflow-x-auto text-sm">
        {[
          ["#grades", "Grades"],
          ["#features", "Features"],
          ["#photos", "Photos"],
          ["#details", "Details"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-line px-3.5 py-1.5 whitespace-nowrap">
            {label}
          </a>
        ))}
      </nav>

      <div id="grades" className="scroll-mt-20">
        <Section title="Grades" description="All grades of this generation in one grid. Open a grade for its photos.">
          <GradeSpecsGrid
            key={gridKey}
            generationId={g.id}
            initial={d.grades.map((x) => ({
              id: x.id,
              name: x.name,
              data_status: x.data_status as DataStatus,
              images: x.images,
              saved: true,
              fields: Object.fromEntries(GRADE_FIELDS.map((f) => [f.key, str(x[f.key])])),
            }))}
          />
        </Section>
      </div>

      <div id="features" className="scroll-mt-20">
        <Section title="Features" description="Safety, comfort, exterior and technology. Tick, cross or type a value for each grade.">
          <FeatureGridEditor key={gridKey} generationId={g.id} data={{ grades: d.grades.map((x) => ({ id: x.id, name: x.name })), features: d.features, values: d.cells }} />
        </Section>
      </div>

      <div id="photos" className="scroll-mt-20">
        <Section title="Generation photos" description="Shown for all grades. Grade-specific photos are on each grade's page.">
          <SpecImageManager owner={{ kind: "generation", id: g.id }} initial={d.images} />
        </Section>
      </div>

      <div id="details" className="scroll-mt-20">
        <GenerationForm
          key={g.updated_at}
          cancelHref={`/admin/tools/models/${d.model.id}`}
          initial={{
            id: g.id,
            model_id: d.model.id,
            model_slug: d.model.slug,
            code: g.code,
            slug: g.slug,
            chassis_codes: g.chassis_codes ?? [],
            local_name: g.local_name,
            production_start: g.production_start,
            production_end: g.production_end,
            body_type: g.body_type,
            price_min_lkr: g.price_min_lkr === null ? null : Number(g.price_min_lkr),
            price_max_lkr: g.price_max_lkr === null ? null : Number(g.price_max_lkr),
            price_updated_on: g.price_updated_on,
            pros: toLocalizedList(g.pros),
            cons: toLocalizedList(g.cons),
            data_status: g.data_status,
          }}
        />
      </div>
      <DeleteSpecButton kind="generation" id={g.id} label={d.title} after={`/admin/tools/models/${d.model.id}`} />
    </div>
  );
}
