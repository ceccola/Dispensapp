import { Skeleton } from "@/components/ui/skeleton";
//Skeleton da mostrare durante il caricamento dei pasti
export function MealSkeleton() {
	return (
		<div className="space-y-4">
			<Skeleton className="h-9 w-full" />
			{Array.from({ length: 7 }).map((_, i) => (
				<div key={i} className="space-y-2 rounded-md border p-4">
					<Skeleton className="h-4 w-28" />
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-10 w-full" />
				</div>
			))}
		</div>
	);
}
