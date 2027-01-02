"use client";

import { useParams } from "next/navigation";
import { Gate } from "@/components/gate";
import { Wordmark } from "@/components/wordmark";
import type { SpaceId } from "@/lib/spaces";

export default function LogoPage() {
  const space = useParams<{ space: SpaceId }>().space;
  return <Gate key={space} space={space}>{(session) => <Wordmark space={space} session={session} />}</Gate>;
}
