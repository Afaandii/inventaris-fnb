import React from "react";

export const ProductTableSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="flex items-center gap-2">
        <div className="h-3 w-20 bg-muted/60 rounded-md" />
        <div className="h-3 w-3 bg-muted/40 rounded-full" />
        <div className="h-3 w-28 bg-muted/60 rounded-md" />
      </div>

      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-muted/80 rounded-xl" />
          <div className="h-3 w-72 bg-muted/50 rounded-md" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 bg-muted/60 rounded-xl" />
          <div className="h-10 w-36 bg-muted/80 rounded-xl" />
        </div>
      </div>

      {/* Stat Metric Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-4 rounded-2xl border border-border/50 bg-card/40 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 bg-muted/60 rounded-md" />
              <div className="w-8 h-8 rounded-xl bg-muted/50" />
            </div>
            <div className="h-8 w-16 bg-muted/80 rounded-lg" />
          </div>
        ))}
      </div>

      {/* Table Container Skeleton */}
      <div className="rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="h-9 w-36 bg-muted/50 rounded-xl" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-full sm:w-64 bg-muted/50 rounded-xl" />
            <div className="h-9 w-20 bg-muted/50 rounded-xl" />
          </div>
        </div>

        <div className="hidden md:block space-y-3 pt-2">
          <div className="h-10 w-full bg-muted/40 rounded-xl" />
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between py-3 px-2 border-b border-border/30"
            >
              <div className="h-4 w-8 bg-muted/50 rounded" />
              <div className="h-4 w-44 bg-muted/60 rounded" />
              <div className="h-4 w-24 bg-muted/50 rounded" />
              <div className="h-4 w-20 bg-muted/50 rounded" />
              <div className="h-4 w-20 bg-muted/50 rounded" />
              <div className="h-5 w-16 bg-muted/50 rounded-full" />
              <div className="flex items-center gap-1.5">
                <div className="h-7 w-7 bg-muted/60 rounded-lg" />
                <div className="h-7 w-7 bg-muted/60 rounded-lg" />
                <div className="h-7 w-7 bg-muted/60 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ProductFormSkeleton: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-pulse">
      <div className="flex items-center gap-2">
        <div className="h-3 w-20 bg-muted/60 rounded-md" />
        <div className="h-3 w-3 bg-muted/40 rounded-full" />
        <div className="h-3 w-28 bg-muted/60 rounded-md" />
      </div>

      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-muted/80 rounded-xl" />
          <div className="h-3 w-80 bg-muted/50 rounded-md" />
        </div>
        <div className="h-9 w-24 bg-muted/60 rounded-xl" />
      </div>

      <div className="rounded-2xl border border-border/70 bg-card/60 p-6 space-y-5">
        <div className="h-4 w-40 bg-muted/70 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-24 bg-muted/60 rounded" />
              <div className="h-10 w-full bg-muted/50 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ProductDetailSkeleton: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-pulse">
      <div className="flex items-center gap-2">
        <div className="h-3 w-20 bg-muted/60 rounded-md" />
        <div className="h-3 w-3 bg-muted/40 rounded-full" />
        <div className="h-3 w-28 bg-muted/60 rounded-md" />
      </div>

      <div className="flex items-center justify-between border-b border-border/60 pb-5">
        <div className="space-y-2">
          <div className="h-7 w-64 bg-muted/80 rounded-xl" />
          <div className="h-3 w-48 bg-muted/50 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 bg-muted/70 rounded-xl" />
          <div className="h-9 w-24 bg-muted/50 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border/70 bg-card/60 p-6 space-y-4"
          >
            <div className="h-4 w-40 bg-muted/70 rounded" />
            <div className="space-y-3">
              <div className="h-4 w-full bg-muted/50 rounded" />
              <div className="h-4 w-3/4 bg-muted/50 rounded" />
              <div className="h-4 w-1/2 bg-muted/50 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
