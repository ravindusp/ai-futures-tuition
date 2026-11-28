import { HostScreen } from "@/components/quiz/host-screen";

export default async function HostPage({ params }: PageProps<"/host/[code]">) {
  const { code } = await params;
  return <HostScreen code={code.toUpperCase()} publicUrl={process.env.PUBLIC_URL || undefined} />;
}
