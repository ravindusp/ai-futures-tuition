import { Player } from "@/components/quiz/client-only";

export default async function PlayPage({ params }: PageProps<"/play/[code]">) {
  const { code } = await params;
  return <Player code={code.toUpperCase()} />;
}
