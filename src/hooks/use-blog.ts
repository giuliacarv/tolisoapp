/**
 * ORQUESTRAÇÃO DO BLOG PÚBLICO (FILTROS, BUSCA E CATEGORIAS ATIVAS)
 */

import { useMemo, useState } from "react";

import {
  BLOG_CATEGORIES,
  filterAndSortPublicBlogPosts,
  type BlogCategoryId,
  type BlogFilterState,
  type BlogSortId,
  type PublicBlogPost,
} from "@/domain/blog";
import { useResource } from "@/hooks/use-async-resource";
import { blogQueries } from "@/services";

const EMPTY_POSTS: readonly PublicBlogPost[] = [];

export const INITIAL_BLOG_FILTERS: BlogFilterState = {
  term: "",
  category: "all",
  tag: null,
  sort: "recent",
};

export interface BlogCategoryOption {
  readonly id: BlogCategoryId;
  readonly label: string;
  readonly count: number;
}

export interface UseBlogCatalogOptions {
  readonly filters?: BlogFilterState;
  readonly onFiltersChange?: (
    next: BlogFilterState,
    reason: "term" | "category" | "tag" | "sort" | "reset",
  ) => void;
  readonly initialCategory?: BlogCategoryId | "all";
  readonly initialTerm?: string;
  readonly initialPosts?: PublicBlogPost[];
}

export function useBlogCatalog(options?: UseBlogCatalogOptions) {
  const resource = useResource({
    ...blogQueries.list(),
    ...(options?.initialPosts !== undefined ? { initialData: options.initialPosts } : {}),
  });
  const [internalFilters, setInternalFilters] = useState<BlogFilterState>(() => ({
    ...INITIAL_BLOG_FILTERS,
    category: options?.initialCategory ?? "all",
    term: options?.initialTerm ?? "",
  }));

  const isControlled = Boolean(options?.filters && options?.onFiltersChange);
  const filters = isControlled && options?.filters ? options.filters : internalFilters;

  function updateFilters(
    updater: (prev: BlogFilterState) => BlogFilterState,
    reason: "term" | "category" | "tag" | "sort" | "reset",
  ) {
    if (isControlled && options?.filters && options?.onFiltersChange) {
      options.onFiltersChange(updater(options.filters), reason);
      return;
    }
    setInternalFilters(updater);
  }

  const allPosts = resource.data ?? EMPTY_POSTS;

  const categoryOptions = useMemo<BlogCategoryOption[]>(() => {
    const counts = new Map<BlogCategoryId, number>();
    for (const post of allPosts) {
      counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
    }
    return BLOG_CATEGORIES.map((category) => ({
      id: category.id,
      label: category.label,
      count: counts.get(category.id) ?? 0,
    })).filter((option) => option.count > 0);
  }, [allPosts]);

  const results = useMemo(
    () => filterAndSortPublicBlogPosts(allPosts, filters),
    [allPosts, filters],
  );

  const hasActiveFilters =
    Boolean(filters.term.trim()) || filters.category !== "all" || Boolean(filters.tag);

  const featuredPost = useMemo(() => {
    if (hasActiveFilters || results.length === 0) return null;
    return results.find((post) => post.featured) ?? results[0];
  }, [hasActiveFilters, results]);

  const gridPosts = useMemo(() => {
    if (!featuredPost) return results;
    return results.filter((post) => post.id !== featuredPost.id);
  }, [featuredPost, results]);

  function setTerm(term: string) {
    updateFilters((prev) => ({ ...prev, term }), "term");
  }

  function setCategory(category: BlogCategoryId | "all") {
    updateFilters((prev) => ({ ...prev, category }), "category");
  }

  function setTag(tag: string | null) {
    updateFilters((prev) => ({ ...prev, tag }), "tag");
  }

  function setSort(sort: BlogSortId) {
    updateFilters((prev) => ({ ...prev, sort }), "sort");
  }

  function reset() {
    updateFilters(() => INITIAL_BLOG_FILTERS, "reset");
  }

  return {
    allPosts,
    results,
    featuredPost,
    gridPosts,
    categoryOptions,
    filters,
    hasActiveFilters,
    setTerm,
    setCategory,
    setTag,
    setSort,
    reset,
    isLoading: resource.isLoading,
    isFetching: resource.isFetching,
    error: resource.error,
    refetch: resource.refetch,
  };
}
