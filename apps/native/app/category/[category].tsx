import { useLocalSearchParams } from "expo-router";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryNav } from "@/components/category-nav";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { PostCard } from "@/components/post-card";
import { ErrorState, LoadingState } from "@/components/screen-state";
import { getCategories, getCategoryPosts } from "@/lib/api";
import { useApi } from "@/lib/hooks";

function sortedCategoryNames(
  data: Awaited<ReturnType<typeof getCategories>> | null | undefined,
): string[] {
  return (data?.categories.map((c) => c.category) ?? []).toSorted((a, b) => a.localeCompare(b));
}

type CategoryHeaderProps = {
  category: string;
  categoryNames: string[];
  categoriesError?: string;
  hasCategories: boolean;
};

function CategoryHeader({
  category,
  categoryNames,
  categoriesError,
  hasCategories,
}: CategoryHeaderProps) {
  return (
    <View className="gap-4 pb-2 pt-4">
      <PageHeader title={category} description={`Posts in "${category}" category`} />
      {categoryNames.length > 0 && <CategoryNav categories={categoryNames} active={category} />}
      {categoriesError !== undefined && !hasCategories && (
        <Text className="text-xs text-muted">Could not load category list.</Text>
      )}
    </View>
  );
}

type EmptyPostsProps = {
  category: string;
  loading: boolean;
  error?: string;
  hasData: boolean;
  onRetry: () => void;
};

function EmptyPosts({ category, loading, error, hasData, onRetry }: EmptyPostsProps) {
  if (loading && !hasData) return <LoadingState />;
  if (error !== undefined && !hasData) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }
  return (
    <View>
      <Text className="text-sm text-muted">No posts found in category "{category}".</Text>
    </View>
  );
}

export default function CategoryPostsScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const decodedCategory = decodeURIComponent(category ?? "");
  const { data, loading, refreshing, error, refetch } = useApi(
    () => getCategoryPosts(decodedCategory),
    [decodedCategory],
  );
  const categories = useApi(() => getCategories());
  const insets = useSafeAreaInsets();

  const handleRefresh = () => {
    void refetch();
    void categories.refetch();
  };

  if (loading && !data && !categories.data) {
    return (
      <Container isScrollable={false}>
        <LoadingState />
      </Container>
    );
  }

  if (error && !data && !categories.data) {
    return (
      <Container isScrollable={false}>
        <ErrorState message={error} onRetry={handleRefresh} />
      </Container>
    );
  }

  const posts = data?.posts ?? [];
  const categoryNames = sortedCategoryNames(categories.data);
  const categoriesError = categories.error ?? undefined;

  return (
    <Container isScrollable={false}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PostCard post={item} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || categories.refreshing}
            onRefresh={handleRefresh}
          />
        }
        ListHeaderComponent={
          <CategoryHeader
            category={decodedCategory}
            categoryNames={categoryNames}
            categoriesError={categoriesError}
            hasCategories={Boolean(categories.data)}
          />
        }
        ListEmptyComponent={
          <EmptyPosts
            category={decodedCategory}
            loading={loading}
            error={error ?? undefined}
            hasData={Boolean(data)}
            onRetry={() => void refetch()}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 24,
          gap: 20,
        }}
      />
    </Container>
  );
}
