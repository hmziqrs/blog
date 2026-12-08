import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader } from "@/components/app-header";
import { CategoryBadge } from "@/components/category-badge";
import { PageHeader } from "@/components/page-header";
import { ErrorState, LoadingState } from "@/components/screen-state";
import { TagBadge } from "@/components/tag-badge";
import { getCategories, getTags } from "@/lib/api";
import { useApi } from "@/lib/hooks";

type QueryState = { data: unknown; loading: boolean; refreshing: boolean; error: string | null };

function isInitialLoading(tags: QueryState, categories: QueryState): boolean {
  return !tags.data && !categories.data && (tags.loading || categories.loading);
}

function allFailed(tags: QueryState, categories: QueryState): boolean {
  return !tags.data && !categories.data && Boolean(tags.error) && Boolean(categories.error);
}

function failureMessage(tags: QueryState, categories: QueryState): string {
  return tags.error ?? categories.error ?? "Failed to load explore data";
}

function countLabel(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function ScreenBody({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-1 bg-base-100">
      <AppHeader />
      {children}
    </View>
  );
}

type ExploreSectionProps<T> = {
  title: string;
  items: T[];
  tail: string;
  nounOne: string;
  nounMany: string;
  loading: boolean;
  error?: string;
  loadingLabel: string;
  emptyLabel: string;
  renderItem: (item: T) => React.ReactNode;
};

function ExploreSection<T>({
  title,
  items,
  tail,
  nounOne,
  nounMany,
  loading,
  error,
  loadingLabel,
  emptyLabel,
  renderItem,
}: ExploreSectionProps<T>) {
  const description =
    items.length > 0 ? `${countLabel(items.length, nounOne, nounMany)} ${tail}` : undefined;
  return (
    <View>
      <PageHeader title={title} description={description} />
      {loading && <Text className="text-sm text-muted">{loadingLabel}</Text>}
      {error !== undefined && <Text className="mb-2 text-sm text-red-500">{error}</Text>}
      {!loading && error === undefined && items.length === 0 && (
        <Text className="text-sm text-muted">{emptyLabel}</Text>
      )}
      <View className="flex-row flex-wrap gap-3">{items.map(renderItem)}</View>
    </View>
  );
}

export default function ExploreScreen() {
  const tags = useApi(() => getTags());
  const categories = useApi(() => getCategories());
  const insets = useSafeAreaInsets();

  const isLoading = isInitialLoading(tags, categories);
  const isRefreshing = tags.refreshing || categories.refreshing;

  const handleRefresh = () => {
    void tags.refetch();
    void categories.refetch();
  };

  if (isLoading) {
    return (
      <ScreenBody>
        <LoadingState />
      </ScreenBody>
    );
  }

  if (allFailed(tags, categories)) {
    return (
      <ScreenBody>
        <ErrorState message={failureMessage(tags, categories)} onRetry={handleRefresh} />
      </ScreenBody>
    );
  }

  return (
    <ScreenBody>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 24,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-10 pt-4">
          <ExploreSection
            title="Tags"
            items={tags.data?.tags ?? []}
            tail="across published posts"
            nounOne="tag"
            nounMany="tags"
            loading={tags.loading}
            error={tags.error ?? undefined}
            loadingLabel="Loading tags..."
            emptyLabel="No tags yet."
            renderItem={(t) => <TagBadge key={t.tag} tag={t.tag} count={t.count} size="lg" />}
          />

          <ExploreSection
            title="Categories"
            items={categories.data?.categories ?? []}
            tail="in the archive"
            nounOne="category"
            nounMany="categories"
            loading={categories.loading}
            error={categories.error ?? undefined}
            loadingLabel="Loading categories..."
            emptyLabel="No categories yet."
            renderItem={(c) => (
              <CategoryBadge key={c.category} category={c.category} count={c.count} size="lg" />
            )}
          />

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>
    </ScreenBody>
  );
}
