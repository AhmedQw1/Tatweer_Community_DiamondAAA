import { useEffect, useState } from 'react'
import { watchPosts, watchReports, type Post, type Report } from '../lib/community'

/** Live board. Admins also receive hidden posts so they can restore them. */
export function usePosts(includeHidden: boolean) {
  const [result, setResult] = useState<{ key: boolean; posts: Post[]; failed: boolean } | null>(null)

  useEffect(
    () =>
      watchPosts(
        includeHidden,
        (posts) => setResult({ key: includeHidden, posts, failed: false }),
        () => setResult({ key: includeHidden, posts: [], failed: true }),
      ),
    [includeHidden],
  )

  const current = result?.key === includeHidden ? result : null
  return { posts: current?.posts ?? [], loading: !current, failed: !!current?.failed }
}

export function useReports(enabled: boolean) {
  const [reports, setReports] = useState<Report[] | null>(null)

  useEffect(() => {
    if (!enabled) return
    return watchReports(setReports, () => setReports([]))
  }, [enabled])

  return { reports: enabled ? (reports ?? []) : [], loading: enabled && reports === null }
}
