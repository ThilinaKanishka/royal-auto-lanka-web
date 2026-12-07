import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getModelAdmin, listSpecTree } from "@/lib/admin/specs";
import { isUuid } from "@/lib/admin/forms";
import { BODY_LABEL, generationLabel, yearRange, type BodyType, type DataStatus } from "@/lib/specs";
import { ModelForm } from "@/components/admin/specs/SpecForms";
import { DeleteSpecButton, StatusControl } from "@/components/admin/specs/SpecControls";
import GradeCards from "@/components/admin/specs/GradeCards";
import { Notice, Section } from "@/components/admin/ui";
import { IconPlus } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Edit model" };

export default async function EditModelPage({ params, searchParams }: PageProps<"/admin/tools/models/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  if (!isUuid(id)) notFound();
  const [found, brands] = await Promise.all([getModelAdmin(id), listSpecTree()]);
  if (!found) notFound();
  const { model: m, brand, generations } = found;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/tools/models" className="text-sm text-mist hover:text-cream">
            ← Models & grades
          </Link>
          <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">
            {brand.name} {m.name}
          </h1>
        </div>
        <StatusControl kind="model" id={m.id} status={m.data_status} withGrades />
      </div>
      {saved && <Notice>Model saved.</Notice>}

      <Section
        title="Generations and grades"
        description="Newest first. Each generation has every grade the maker sold (e.g. A15, A15 G Package, A18). Open a grade to fill its specs, features and photos."
        action={
          <Link href={`/admin/tools/generations/new?model=${m.id}`} className="btn btn-ghost min-h-9 px-3.5 py-1.5 text-xs">
            <IconPlus width={16} height={16} /> Generation
          </Link>
        }
      >
        {generations.length === 0 ? (
          <p className="text-sm text-mist">No generations yet.</p>
        ) : (
          <div className="space-y-8">
            {generations.map((g) => (
              <section key={g.id} aria-labelledby={`gen-${g.id}`} className="rounded-2xl border border-line p-3 sm:p-4">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-ink">
                    {g.cover && <Image src={g.cover} alt="" fill sizes="80px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 id={`gen-${g.id}`} className="font-medium">
                      <Link href={`/admin/tools/generations/${g.id}`} className="hover:text-gold-light">
                        {generationLabel({ code: g.code, localName: g.local_name })}
                      </Link>
                    </h3>
                    <p className="truncate text-xs text-mist">
                      {[yearRange(g.production_start, g.production_end, "now"), g.body_type ? BODY_LABEL[g.body_type as BodyType] : "", g.chassis_codes.join(", ")].filter(Boolean).join(" · ")}
                    </p>
                    <p className="text-xs text-mist">
                      {g.grades.length} grades{g.needsReview > 0 && <span className="text-amber-200"> · {g.needsReview} to review</span>}
                      {" · "}
                      <Link href={`/admin/tools/generations/${g.id}`} className="text-gold hover:text-gold-light">
                        Features, photos and details
                      </Link>
                    </p>
                  </div>
                  <StatusControl kind="generation" id={g.id} status={g.data_status as DataStatus} withGrades />
                </div>
                <GradeCards generationId={g.id} grades={g.grades} />
              </section>
            ))}
          </div>
        )}
      </Section>

      <ModelForm
        key={m.updated_at}
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        brandSlugs={Object.fromEntries(brands.map((b) => [b.id, b.slug]))}
        initial={{ id: m.id, brand_id: m.brand_id, name: m.name, slug: m.slug, tagline: m.tagline, data_status: m.data_status }}
      />
      <DeleteSpecButton kind="model" id={m.id} label={`${brand.name} ${m.name}`} after="/admin/tools/models" />
    </div>
  );
}
