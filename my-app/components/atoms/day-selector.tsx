export const DAYS_OF_WEEK = [
    { name: "Sunday", value: "Su", number: 0 },
    { name: "Monday", value: "M", number: 1 },
    { name: "Tuesday", value: "T", number: 2 },
    { name: "Wednesday", value: "W", number: 3 },
    { name: "Thursday", value: "Th", number: 4 },
    { name: "Friday", value: "F", number: 5 },
    { name: "Saturday", value: "S", number: 6 },
];

interface DaySelectorProps {
    label: string;
    selected: string[];
    onChange: (days: string[]) => void;
}

export default function DaySelector({ label, selected, onChange }: DaySelectorProps) {
    return (
        <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold">
                {label} <span className="text-red">*</span>
            </legend>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {DAYS_OF_WEEK.map(({ name, value }) => {
                    const active = selected.includes(value);
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-label={name}
                            aria-pressed={active}
                            onClick={() => onChange(active
                                ? selected.filter((day) => day !== value)
                                : [...selected, value]
                            )}
                            className={`min-h-11 rounded-xl border text-sm font-semibold transition-colors focus-visible:outline-offset-2 focus-visible:outline-brand ${
                                active
                                    ? "border-brand bg-brand text-white"
                                    : "border-brand/20 text-brand hover:bg-mist"
                            }`}
                        >
                            {name.slice(0, 2)}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}
