import { AquaQuizProjection } from "@/components/autor-tools/aquaquiz/session";

export default async function AquaQuizProjectionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return <AquaQuizProjection sessionId={sessionId} />;
}
