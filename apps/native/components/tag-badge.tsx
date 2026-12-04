import { router } from "expo-router";
import { Pressable, Text } from "react-native";

import { triggerSelectionHaptic } from "@/lib/haptics";

interface TagBadgeProps {
  tag: string;
  count?: number;
  size?: "sm" | "md" | "lg";
}

export function TagBadge({ tag, count, size = "md" }: TagBadgeProps) {
  const { py, px, text } = {
    sm: { py: "py-0.5", px: "px-2", text: "text-[0.62rem]" },
    md: { py: "py-1", px: "px-2.5", text: "text-[0.68rem]" },
    lg: { py: "py-1.5", px: "px-3", text: "text-[0.72rem]" },
  }[size];

  return (
    <Pressable
      onPress={() => {
        triggerSelectionHaptic();
        router.push(`/tags/${encodeURIComponent(tag)}`);
      }}
      className={`items-center justify-center rounded-md bg-base-200/80 active:bg-primary/10 ${px} ${py}`}
    >
      <Text className={`font-medium text-soft active:text-primary ${text}`}>
        #{tag}
        {count != null && <Text className="opacity-40"> · {count}</Text>}
      </Text>
    </Pressable>
  );
}
