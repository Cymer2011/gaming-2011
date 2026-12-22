import UnsubscribeForm from "@/components/account/UnsubscribeForm";

export default function UnsubscribePage({ searchParams }) {
  const token = typeof searchParams?.token === "string" ? searchParams.token : "";
  return <main className="mx-auto mt-20 max-w-md px-6 text-white"><UnsubscribeForm token={token} /></main>;
}
