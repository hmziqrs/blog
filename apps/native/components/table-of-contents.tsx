import { Text, View } from "react-native";

import type { MarkdownHeading } from "@/lib/markdown";

interface TableOfContentsProps {
  headings: MarkdownHeading[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  const filtered = headings.filter((h) => h.depth >= 2 && h.depth <= 3);
  if (filtered.length < 3) return null;

  return (
    <View className="page-panel mb-8 p-4">
      <Text className="mb-3 text-sm font-semibold uppercase tracking-wider text-soft">
        On this page
      </Text>
      <View className="gap-1.5">
        {filtered.map((heading) => (
          <View
            key={`${heading.slug}-${heading.text}`}
            style={heading.depth === 3 ? { paddingLeft: 16 } : undefined}
          >
            <Text className="text-sm leading-snug text-soft">{heading.text}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
