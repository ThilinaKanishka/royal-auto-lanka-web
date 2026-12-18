import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getServiceBookForAdmin, listSoldVehicles } from "@/lib/admin/service-books";
import BookForm from "@/components/admin/service-books/BookForm";

export const metadata: Metadata = { title: "Edit service book" };

export default async function EditServiceBookPage({ params }: PageProps<"/admin/service-books/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [found, vehicles] = await Promise.all([getServiceBookForAdmin(id), listSoldVehicles()]);
  if (!found) notFound();
  const b = found.book;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Edit service book</h1>
      <BookForm
        vehicles={vehicles}
        initial={{
          id: b.id,
          vehicleId: b.vehicleId,
          vehicleName: b.vehicleName,
          vehicleYear: b.vehicleYear,
          vehicleImage: b.vehicleImage,
          buyerName: b.buyerName,
          buyerPhone: b.buyerPhone,
          buyerEmail: b.buyerEmail ?? "",
          language: b.language,
          saleDate: b.saleDate,
          licenceExpiry: b.licenceExpiry ?? "",
          insuranceExpiry: b.insuranceExpiry ?? "",
          nextServiceDate: b.nextServiceDate ?? "",
          nextServiceKm: b.nextServiceKm,
          remindersEnabled: b.remindersEnabled,
        }}
      />
    </div>
  );
}
