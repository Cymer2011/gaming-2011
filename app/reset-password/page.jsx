import PasswordResetConfirmForm from "@/components/account/PasswordResetConfirmForm";

export default function ResetPasswordPage({ searchParams }) {
  const token = typeof searchParams?.token === "string" ? searchParams.token : "";
  return <main className="mx-auto mt-20 max-w-md px-6 text-white"><PasswordResetConfirmForm token={token} /></main>;
}
