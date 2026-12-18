import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listSoldVehicles } from "@/lib/admin/service-books";
import { todayInColombo } from "@/lib/format";
import BookForm from "@/components/admin/service-books/BookForm";

export const metadata: Metadata = { title: "New service book" };

export default async function NewServiceBookPage({ searchParams }: PageProps<"/admin/service-books/new">) {
  await requireAdmin();
  const { vehicle } = await searchParams;
  const vehicles = await listSoldVehicles();
  const picked = typeof vehicle === "string" ? vehicles.find((v) => v.id === vehicle) : undefined;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">New service book</h1>
      <BookForm
        vehicles={vehicles}
        initial={{
          id: null,
          vehicleId: picked?.id ?? null,
          vehicleName: picked?.name ?? "",
          vehicleYear: picked?.year ?? null,
          vehicleImage: picked?.image ?? null,
          buyerName: "",
          buyerPhone: "",
          buyerEmail: "",
          language: "en",
          saleDate: picked?.soldOn ?? todayInColombo(),
          licenceExpiry: "",
          insuranceExpiry: "",
          nextServiceDate: "",
          nextServiceKm: null,
          remindersEnabled: true,
        }}
      />
    </div>
  );
}
