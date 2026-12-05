import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/auth";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getAdmin()) redirect("/admin");
  const { denied } = await searchParams;

  return (
    <main className="grid min-h-svh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.png" alt="Royal Auto Lanka" width={62} height={80} priority style={{ height: 80, width: "auto" }} />
          <h1 className="mt-5 font-display text-2xl tracking-[0.08em] uppercase">Admin panel</h1>
          <p className="mt-1 text-sm text-mist">Royal Auto Lanka</p>
        </div>
        <LoginForm denied={denied === "1"} />
      </div>
    </main>
  );
}
