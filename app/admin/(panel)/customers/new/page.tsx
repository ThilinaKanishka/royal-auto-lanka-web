import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import StoryForm from "@/components/admin/StoryForm";

export const metadata: Metadata = { title: "Add customer story" };

export default async function NewStoryPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Add customer story</h1>
      <StoryForm
        initial={{
          id: null,
          photo: "",
          firstName: "",
          town: "",
          vehicle: "",
          deliveredOn: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }),
          review: "",
          reviewLang: "en",
          rating: 5,
          permission: false,
          published: true,
        }}
      />
    </div>
  );
}
