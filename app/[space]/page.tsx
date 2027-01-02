"use client";

import { useParams } from "next/navigation";
import { Gate } from "@/components/gate";
import { SpaceStudio } from "@/components/space";
import type { SpaceId } from "@/lib/spaces";

export default function SpacePage() {
  const space = useParams<{ space: SpaceId }>().space;
  return <Gate key={space} space={space}>{(session) => <SpaceStudio space={space} session={session} />}</Gate>;
}
