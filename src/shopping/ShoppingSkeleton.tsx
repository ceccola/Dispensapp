import { Skeleton } from '@/components/ui/skeleton'

export function ShoppingSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="Caricamento lista della spesa">
      
      <Skeleton className="h-6 w-40" />

      {/* righe */}
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-5 w-5 rounded" />   
          <Skeleton className='h-4 flex-1 max-w-*'/>
          <Skeleton className='h-4 w-12 ml-auto'/>
        </div>
      ))}
    </div>
  )
}