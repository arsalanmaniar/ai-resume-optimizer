import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CopyButton from "@/components/CopyButton";

interface GeneratedContentProps {
  title: string;
  content: string;
}

/** Reusable card for a block of AI-generated text with a copy button. */
export default function GeneratedContent({ title, content }: GeneratedContentProps) {
  if (!content) return null;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{title}</CardTitle>
        <CopyButton value={content} />
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {content}
        </p>
      </CardContent>
    </Card>
  );
}
