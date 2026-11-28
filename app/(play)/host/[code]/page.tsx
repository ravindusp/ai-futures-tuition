import { HostScreen } from "@/components/quiz/client-only";

export default async function HostPage({ params }: PageProps<"/host/[code]">) {
  const { code } = await params;
  return <HostScreen code={code.toUpperCase()} publicUrl={process.env.PUBLIC_URL || undefined} />;
}
