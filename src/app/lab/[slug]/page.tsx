import { experiments, findExperiment } from "@/lib/catalog";
import Lab from "@/components/Lab";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return experiments.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const experiment = findExperiment((await params).slug);
  return { title: experiment.title, description: experiment.description.en };
}
export default async function ExperimentPage({ params }: Props) {
  const experiment = findExperiment((await params).slug);
  return <Lab key={experiment.slug} item={experiment} />;
}
