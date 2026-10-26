import { Skeleton } from "../components/ui/skeleton";
import { Card, CardContent, CardHeader } from "../components/ui/card";
export function RecipesSkeleton() {
	return (
		<div className="space-y-4 p-4">
			{[0,1].map((i)=>(
				<Card key={i}>
					<CardHeader>
						<Skeleton className="h-5 w-24"/>
					</CardHeader>
					<CardContent className="space-y-3">
						{[0,1,2].map((j)=>(
							<div key={j} className="flex items-center justify-between">
								<Skeleton className="h-4 w-40"/>
								<Skeleton className="h-4 w-14"/>
							</div>
						))}
					</CardContent>
				</Card>
			))}
		</div>
	)
}