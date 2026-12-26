import { StudioWorkspace } from "@/components/studio/StudioWorkspace";
import { DEFAULT_REWRITE_OPTIONS, rewriteText } from "@/lib/rewrite";
import { SAMPLE_DRAFTS } from "@/lib/samples/drafts";

export default async function HomePage() {
  const initialSample = SAMPLE_DRAFTS[0];
  const initialResult = await rewriteText(initialSample.text, DEFAULT_REWRITE_OPTIONS);

  return <StudioWorkspace initialResult={initialResult} />;
}
