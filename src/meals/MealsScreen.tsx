import { useState } from "react";
import {
	addDays,
	dateKey,
	formatDay,
	formatShort,
	keyFromLocalDate,
	localDateFromKey,
	mealId,
	SLOTS,
	weekDays,
	type Slot,
} from "./dates";
import { useMeals, type MealsValue } from "./useMeals";
import { MealSkeleton } from "./MealSkeleton";
import { Button } from "@/components/ui/button";
import {
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	LoaderCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "cn";
import { useRecipes } from "@/recipes/useRecipes";
import { RecipePickerDialog } from "./RecipePickerDialog";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { it } from "date-fns/locale";

type Picking = { day: string; slot: Slot } | null;

const capitalize = (s: string) => {
	return `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
};

export function MealsScreen({ groupId }: { groupId: string }) {
	const [anchor, setAnchor] = useState(() => dateKey(new Date()));
	const requestedDays = weekDays(anchor);
	const from = requestedDays[0];
	const toExclusive = addDays(requestedDays[6], 1);
	const meals = useMeals(groupId, from, toExclusive);
	const recipes = useRecipes();
	const [picking, setPicking] = useState<Picking>(null);
	const [calendarOpen, setCalendarOpen] = useState(false);
	//Pasti già caricati
	const [cachedWeek, setCachedWeek] = useState<{
		anchor: string;
		meals: Extract<MealsValue, { status: "ready" }>;
	} | null>(null);

	if ( //Aggiorna la cache se è cambiata la settimana o ci sono nuovi giorni caricati
		meals.status === "ready" &&
		(cachedWeek?.anchor !== anchor || cachedWeek.meals !== meals)
	) {
		setCachedWeek({ anchor, meals });
	}

	if (meals.status === "error")
		return <p>Errore pasti: {meals.error.message}</p>;
	if (recipes.status === "error")
		return <p>Errore ricette: {recipes.error.message}</p>;

	const today = dateKey(new Date());
	const visibleDays = //Giorni da mostrare a schermo
		meals.status === "ready"
			? requestedDays
			: weekDays(cachedWeek?.anchor ?? anchor);
	const visibleMeals = //Pasti da mostrare a schermo
		meals.status === "ready" ? meals : (cachedWeek?.meals ?? null);
	const isCurrentWeek = requestedDays.includes(today);

	const n = visibleMeals?.invalidIds.length ?? 0;
	const showSkeleton =
		recipes.status === "loading" ||
		(meals.status === "loading" && !cachedWeek);
	const isChangingWeek = meals.status === "loading" && cachedWeek !== null;
	return (
		<div className="space-y-4 p-4">
			<div className="flex items-center justify-between gap-2">
				<Button
					type="button"
					variant="outline"
					size="icon"
					aria-label="Settimana precedente"
					onClick={() => setAnchor(addDays(anchor, -7))}
				>
					<ChevronLeft />
				</Button>
				<div className="text-center">
					<Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
						<PopoverTrigger
							render={
								<Button
									type="button"
									variant="ghost"
									size="sm"
									aria-label="Apri calendario"
								>
									{`${formatShort(visibleDays[0])} - ${formatShort(visibleDays[6])}`}
									<CalendarDays className="size-4" />
								</Button>
							}
						/>
						<PopoverContent className="w-auto p-0">
							<Calendar
								mode="single"
								selected={localDateFromKey(anchor)}
								onSelect={(d) => {
									if (d === undefined) return;
									setAnchor(keyFromLocalDate(d));
									setCalendarOpen(false);
								}}
								locale={it}
								weekStartsOn={1}
							/>
						</PopoverContent>
					</Popover>
					<div className="flex items-center justify-center gap-1">
						{isChangingWeek && (
							<>
								<LoaderCircle
									className="size-3.5 animate-spin text-muted-foreground"
									aria-hidden="true"
								/>
								<span className="sr-only" role="status">
									Aggiornamento settimana
								</span>
							</>
						)}
						<Button
							type="button"
							variant="ghost"
							size="sm"
							disabled={isCurrentWeek}
							onClick={() => setAnchor(today)}
						>
							Oggi
						</Button>
					</div>
				</div>
				<Button
					type="button"
					variant="outline"
					size="icon"
					aria-label="Settimana successiva"
					onClick={() => setAnchor(addDays(anchor, 7))}
				>
					<ChevronRight />
				</Button>
			</div>
			{meals.status === "ready" && meals.invalidIds.length > 0 && (
				<p>
					{n === 1
						? "Pasto non leggibile, lo slot può sembrare vuoto"
						: "Pasti non leggibili, gli slot possono sembrare vuoti"}{" "}
				</p>
			)}
			{showSkeleton ? (
				<MealSkeleton />
			) : (
				<div
					key={visibleDays[0]}
					className="space-y-3 animate-in fade-in duration-200 motion-reduce:animate-none"
				>
					{visibleDays.map((day) => {
						const isToday = day === today;
						return (
							<section
								key={day}
								className={cn(
									isToday
										? "overflow-hidden rounded-xl border border-primary/40 bg-card shadow-sm"
										: "space-y-2 rounded-md border p-3",
								)}
							>
								{isToday ? (
									<header className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
										<div className="flex items-center gap-2.5">
											<h2 className="text-sm font-medium capitalize">
												{formatDay(day)}
											</h2>
										</div>
										<Badge variant="secondary">Oggi</Badge>
									</header>
								) : (
									<h2 className="text-sm font-medium capitalize">
										{formatDay(day)}
									</h2>
								)}
								<div
									className={cn(
										"space-y-2",
										isToday && "p-4",
									)}
								>
									{SLOTS.map((slot) => {
										const meal = visibleMeals?.get(
											mealId(day, slot),
										);
										const recipe = meal
											? recipes.get(meal.recipeId)
											: undefined;
										const label =
											meal && recipe
												? recipe.name
												: meal
													? "Ricetta sconosciuta"
													: "Aggiungi";

										return (
											<button
												key={slot}
												type="button"
												disabled={
													meal?.status === "confirmed"
												}
												onClick={() =>
													setPicking({ day, slot })
												}
												className={cn(
													"flex w-full items-center justify-between rounded-md border p-3 text-left disabled:opacity-60",
													isToday &&
														"rounded-lg bg-background transition-colors hover:bg-muted/50",
												)}
											>
												<span className="capitalize">
													{slot}
												</span>
												<span>{label}</span>
												{meal?.status ===
													"confirmed" && (
													<Badge>Confermato</Badge>
												)}
											</button>
										);
									})}
								</div>
							</section>
						);
					})}
				</div>
			)}
			{meals.status === "ready" &&
				recipes.status === "ready" &&
				picking && (
					<RecipePickerDialog
						key={`${picking.day}-${picking.slot}`}
						groupId={groupId}
						day={picking.day}
						slot={picking.slot}
						title={`${capitalize(picking.slot)} · ${formatDay(picking.day)}`}
						meal={meals.get(mealId(picking.day, picking.slot))}
						recipes={recipes.items}
						onClose={() => setPicking(null)}
					/>
				)}
		</div>
	);
}
