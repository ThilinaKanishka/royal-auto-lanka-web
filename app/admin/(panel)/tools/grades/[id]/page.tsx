import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getGradeAdmin } from "@/lib/admin/specs";
import { isUuid } from "@/lib/admin/forms";
import { VARIANT_FIELDS } from "@/lib/specs";
import GradeEditor from "@/components/admin/specs/GradeEditor";
import { DeleteSpecButton, DuplicateGradeButton, StatusControl } from "@/components/admin/specs/SpecControls";
import SpecImageManager from "@/components/admin/specs/SpecImageManager";
import { Notice, Section } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit grade" };

export default async function EditGradePage({ params, searchParams }: PageProps<"/admin/tools/grades/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { copied } = await searchParams;
  if (!isUuid(id)) notFound();
  const d = await getGradeAdmin(id);
  if (!d) notFound();
  const gr = d.grade;
  const back = `/admin/tools/models/${d.model.id}`;
  const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={back} className="text-sm text-mist hover:text-cream">
            ← {d.title}
          </Link>
          <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">{gr.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DuplicateGradeButton id={gr.id} />
          <StatusControl kind="grade" id={gr.id} status={gr.data_status} />
        </div>
      </div>
      {copied && <Notice>This is the copy. Rename it and change what is different. Photos are not copied.</Notice>}

      <GradeEditor
        key={gr.updated_at}
        id={gr.id}
        featuresHref={`/admin/tools/generations/${d.generation.id}#features`}
        features={d.features}
        initial={{
          name: gr.name,
          description: gr.description,
          data_status: gr.data_status,
          variants: d.variants.map((v) => ({ id: v.id, name: v.name, fields: Object.fromEntries(VARIANT_FIELDS.map((f) => [f.key, str(v[f.key])])) })),
          cells: d.cells,
        }}
      />

      <Section title="Grade photos" description="The first exterior photo is the grade's card photo. The generation's photos are used when a grade has none.">
        <SpecImageManager owner={{ kind: "grade", id: gr.id }} initial={d.images} />
      </Section>
      <DeleteSpecButton kind="grade" id={gr.id} label={`${d.title} ${gr.name}`} after={back} />
    </div>
  );
}
