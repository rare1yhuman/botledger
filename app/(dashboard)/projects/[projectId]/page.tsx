import { permanentRedirect } from "next/navigation";

export default async function ProjectDetailPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  permanentRedirect(`/robots/${projectId}`);
}
