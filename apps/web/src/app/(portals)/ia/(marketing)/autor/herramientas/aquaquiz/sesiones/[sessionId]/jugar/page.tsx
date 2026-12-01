import { AquaQuizPlayer } from "@/components/autor-tools/aquaquiz/session";

export default async function AquaQuizPlayerPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return <AquaQuizPlayer sessionId={sessionId} />;
}
