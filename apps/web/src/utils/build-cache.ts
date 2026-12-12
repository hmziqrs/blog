export function oncePerBuild<T>(load: () => Promise<T>) {
  let pending: Promise<T> | undefined;
  return () => {
    if (import.meta.env.DEV) return load();
    return (pending ??= load());
  };
}
