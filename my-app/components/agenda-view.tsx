import moment from "moment";
import Link from "next/link";

const AgendaSection = ({ events, onEventClick, failed }:
    { events: CarpoolCalendarEvent[];
        failed: boolean;
        onEventClick: (event: CarpoolCalendarEvent) => void;
     }) => {
    const today = moment();
    const oneWeekFromNow = moment().add(6, "days");

    // 2) Filter events to only those in [today, today+14days]
    const upcomingEvents = events
        .filter((event) => {
            const eventStart = moment(event.start);
            // Include event if it starts on or after today AND on/before oneWeekFromNow
            return (
                eventStart.isSameOrAfter(today, "day") &&
                eventStart.isSameOrBefore(oneWeekFromNow, "day")
            );
        })
        .sort((a, b) => a.start.getTime() - b.start.getTime());
    console.log(upcomingEvents);

    // 3) Group by date key
    const groupedEvents = upcomingEvents.reduce((acc, event) => {
        const dateKey = moment(event.start).format("YYYY-MM-DD");
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(event);
        return acc;
    }, {} as Record<string, CarpoolCalendarEvent[]>);


    return (
        <div className="w-full text-d">
            <h2 className="text-2xl font-semibold mb-4 text-black">This Week</h2>

            <div className="flex-grow gap-6 overflow-y-auto max-h-[50vh] md:max-h-[80vh] px-3 scrollbar-custom">
                {Object.keys(groupedEvents).length > 0 ? (
                    Object.entries(groupedEvents).map(([date, dailyEvents], index) => (
                        <div key={index} className="flex gap-4">
                            {/* Date heading */}
                            <div className="text-left text-sm md:text-md font-semibold min-w-[60px]">
                                <div>{moment(date).format("MMMM D")}</div>
                                <div className="text-xs md:text-s font-normal">
                                    {moment(date).format("dddd")}
                                </div>
                            </div>

                            {/* Events for this day */}
                            <div className="flex flex-col gap-4 flex-grow mb-10">
                                {dailyEvents.map((event, idx) => (
                                    <button type="button" key={idx}
                                        className="flex w-full flex-col gap-1 rounded-control text-left hover:bg-mist"
                                        onClick={() => onEventClick(event)}
                                    >
                                        <span className="flex items-center flex-wrap justify-between gap-1">
                                            <span className="flex items-center gap-2">
                                                <span
                                                    className="w-4 h-4 rounded-full"
                                                    style={{ backgroundColor: event.color || "#ccc" }}
                                                />
                                                <span className="text-sm font-semibold">{event.title}</span>
                                            </span>
                                            <span className="text-xs font-normal">
                                                {moment(event.start).format("h:mm")} - {moment(event.end).format("h:mm a")}
                                            </span>
                                        </span>

                                        {/* Driving role (if needed) */}
                                        {event.isDriving && (
                                            <span className="text-xs text-black">You are Driving</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))
                ) : failed ? null : (
                    <div className="flex flex-col items-center justify-center mt-5 md:mt-10">
                        <p className="mb-4 text-center text-gray">No rides scheduled for the next seven days.</p>
                        <Link href="/carpools" className="action">View carpools</Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AgendaSection;