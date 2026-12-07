export default function PageSkeleton() {
  return (
    <div className="stack" aria-busy="true" aria-live="polite">
      <div className="skel" style={{ height: 28, width: '55%' }} />
      <div className="skel" style={{ height: 14, width: '80%' }} />
      <div className="skel" style={{ height: 120, borderRadius: 18 }} />
      <div className="skel" style={{ height: 120, borderRadius: 18 }} />
    </div>
  )
}
