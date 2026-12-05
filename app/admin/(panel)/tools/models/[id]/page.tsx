import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getModelForAdmin, listBrandsWithModels } from "@/lib/admin/tools";
import { isUuid } from "@/lib/admin/forms";
import { toLocalized } from "@/lib/i18n-content";
import ModelForm from "@/components/admin/tools/ModelForm";
import GradesEditor from "@/components/admin/tools/GradesEditor";
import GradeGridEditor from "@/components/admin/tools/GradeGridEditor";
import { Notice, Section } from "@/components/admin/ui";
import { IconExternal } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Edit model" };

export default async function EditModelPage({ params, searchParams }: PageProps<"/admin/tools/models/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  if (!isUuid(id)) notFound();
  const [found, brands] = await Promise.all([getModelForAdmin(id), listBrandsWithModels()]);
  if (!found) notFound();
  const { model: m, grid } = found;
  const brand = brands.find((b) => b.id === m.brand_id)?.name ?? "";
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">{brand} {m.name}</h1>
        <div className="flex gap-2 text-sm">
          <Link href="/admin/tools/models" className="btn btn-ghost min-h-10 px-4"><span className="btn-label">All models</span></Link>
          {m.published && grid.grades.length > 0 && (
            <a href={`/en/tools/grade-comparison/${m.slug}`} target="_blank" className="btn btn-ghost min-h-10 px-4">
              <IconExternal width={16} height={16} /> <span className="btn-label">View</span>
            </a>
          )}
        </div>
      </div>
      {saved && <Notice>Model saved. The website is updated.</Notice>}

      <nav className="flex gap-2 overflow-x-auto text-sm">
        <a href="#grades" className="rounded-full border border-line px-3.5 py-1.5 whitespace-nowrap">Grades</a>
        <a href="#grid" className="rounded-full border border-line px-3.5 py-1.5 whitespace-nowrap">Feature grid</a>
        <a href="#details" className="rounded-full border border-line px-3.5 py-1.5 whitespace-nowrap">Details & specs</a>
      </nav>

      <div id="grades" className="scroll-mt-20">
        <Section title="Grades" description="The columns of the Grade Comparison, left to right.">
          <GradesEditor key={grid.grades.map((g) => g.id).join()} modelId={m.id} initial={grid.grades} />
        </Section>
      </div>

      <div id="grid" className="scroll-mt-20">
        <Section title="Feature grid" description="Add the features to compare, then tick, cross or type a value for each grade.">
          <GradeGridEditor key={grid.grades.map((g) => g.id).join()} modelId={m.id} data={grid} />
        </Section>
      </div>

      <div id="details" className="scroll-mt-20">
        <ModelForm
          key={m.updated_at}
          brands={brands.map((b) => ({ id: b.id, name: b.name }))}
          initial={{
            id: m.id,
            folder: `models/${m.id}`,
            brand_id: m.brand_id,
            name: m.name,
            slug: m.slug,
            image: m.image,
            published: m.published,
            price_min: num(m.price_min),
            price_max: num(m.price_max),
            engine: toLocalized(m.engine),
            fuel: m.fuel,
            fuel_economy_kmpl: num(m.fuel_economy_kmpl),
            length_mm: m.length_mm,
            width_mm: m.width_mm,
            height_mm: m.height_mm,
            boot_litres: m.boot_litres,
            seats: m.seats,
            safety: toLocalized(m.safety),
            pros: toLocalized(m.pros),
            cons: toLocalized(m.cons),
          }}
        />
      </div>
    </div>
  );
}
