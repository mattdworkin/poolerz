"use client";

import React, { useEffect, useState } from "react";
import { Calendar, momentLocalizer, View, Views } from "react-big-calendar";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import Loading from "./icons/Loading";
import AgendaSection from "@/components/agenda-view";
import EventModal from "./modals/event-modal";

const localizer = momentLocalizer(moment);

const optimizerDayMap: Record<string, number> = {
    "0": 0,
    "1": 1, // Monday
    "2": 2, // Tuesday
    "3": 3, // Wednesday
    "4": 4, // Thursday
    "5": 5, // Friday
    "6": 6, // Saturday
    "7": 0, // Sunday (0 in moment)
};

const availableColors = [
    "skyblue",
    "#6BCB77", // green
    "#A66DD4",
    "pink",
    "#FF6B6B", // red-ish
    "#FFD93D", // yellow
    "#FF8C42", // orange
];

// Helper method to create calendar event
function createEvents(
    userId: string,
    schedule: Record<string, string>,
    pool: CreateCarpoolData,
    colorIndex: number
): CarpoolCalendarEvent[] {
    const resultEvents: CarpoolCalendarEvent[] = [];

    const { carpoolName } = pool;
    const startTime = pool.startTime || "00:00";
    const endTime = pool.endTime || "01:00";

    // parse time into hours and minutes
    const [hoursStr, minutesStr] = startTime.split(":");
    const hoursStart = parseInt(hoursStr, 10);
    const minutesStart = parseInt(minutesStr, 10);

    const [hours2Str, minutes2Str] = endTime.split(":");
    const hoursEnd = parseInt(hours2Str, 10);
    const minutesEnd = parseInt(minutes2Str, 10);


    Object.keys(schedule).forEach((dayKey) => {
        const dayOfWeek = optimizerDayMap[dayKey];
        const assignedColor =
            availableColors[colorIndex % availableColors.length];
        for (let i = 0; i < 16; i++) {
            const base = moment().startOf("day");
            const eventDate = base.clone().day(dayOfWeek).add(i, "weeks");

            const start = eventDate
                .clone()
                .hour(hoursStart)
                .minute(minutesStart)
                .toDate();
            const end = eventDate
                .clone()
                .hour(hoursEnd)
                .minute(minutesEnd)
                .toDate();

            const userDriving: boolean =
                userId === schedule[dayKey] ? true : false;
            resultEvents.push({
                title: carpoolName,
                start,
                end,
                color: assignedColor,
                isDriving: userDriving,
            });
        }
    });

    return resultEvents;
}

interface SavedGroup {
    members: [string, unknown][];
    driverSchedule: Record<string, string>;
}

async function getData(url: string, signal: AbortSignal) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error("Could not load schedule");
    return response.json();
}

async function loadSchedule(userId: string, signal: AbortSignal) {
    const data = await getData(`/api/join-carpool-data?userId=${encodeURIComponent(userId)}`, signal);
    const pools: Carpool[] = data.createCarpoolData[0]?.userData?.carpools ?? [];
    const results = await Promise.allSettled(pools.map(async ({ carpoolId }) => {
        const query = `?carpoolId=${encodeURIComponent(carpoolId)}`;
        const { results } = await getData("/api/optimization-results" + query, signal);
        const groups: SavedGroup[] = results?.carpools ?? [];
        const group = groups.find(item => item.members?.some(([id]) => id === userId));
        if (!group) return null;
        const details = await getData("/api/create-carpool-data" + query, signal);
        const pool: CreateCarpoolData = details.createCarpoolData[0].createCarpoolData;
        return { pool, schedule: group.driverSchedule };
    }));

    // Keep the original membership order and colors even when requests finish out of order.
    let colorIndex = 0;
    const events = results.flatMap(result => {
        if (result.status === "rejected" || !result.value) return [];
        const { pool, schedule } = result.value;
        return createEvents(userId, schedule, pool, colorIndex++);
    });
    return { events, failed: results.some(result => result.status === "rejected") };
}

export default function CalendarView({ userId }: { userId: string }) {
    const [events, setEvents] = useState<CarpoolCalendarEvent[]>([]);
    const [currentDate, setCurrentDate] = useState<Date>(new Date());
    const [view, setView] = useState<View>(Views.WEEK);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<CarpoolCalendarEvent | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        setLoading(true);
        setFailed(false);
        setEvents([]);
        loadSchedule(userId, signal)
            .then(data => {
                if (signal.aborted) return;
                setEvents(data.events);
                setFailed(data.failed);
            })
            .catch(() => { if (!signal.aborted) setFailed(true); })
            .finally(() => { if (!signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [userId]);

    // Custom event styling using eventPropGetter -- helps us add color
    const eventStyleGetter = (event: CarpoolCalendarEvent) => {
        const backgroundColor = event.color || "#3174ad";
        const style = {
            backgroundColor,
            borderRadius: "5px",
            opacity: 0.8,
            color: "black",
            border: "0",
            display: "block",
        };
        return { style };
    };

    // Callback when an event is clicked -- will later handle this more elegantly
    const onSelectEvent = (event: CarpoolCalendarEvent) => {
        setSelectedEvent(event); // Set the selected event
    };

    const closeModal = () => {
        setSelectedEvent(null); // Close the modal
    };

    // Keep calendar navigation in sync with our state -- Responsible for Back and Next Events working
    const handleNavigate = (newDate: Date) => {
        setCurrentDate(newDate);
    };

    // Default start times to display
    const scrollToTime = moment().startOf("day").hour(8).toDate();

    return (
        <div className="w-full">
            {failed && <p role="alert" className="mb-4 text-darkred">Some schedules couldn’t load. Refresh to try again.</p>}
            {loading ? (
                <div className="flex justify-center items-center w-full flex-grow">
                    <Loading />
                </div>
            ) : (
                <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
                    <div className="panel h-[70vh] min-h-[32rem] min-w-0 p-2 sm:p-5 scrollbar-custom">
                        <Calendar
                            localizer={localizer}
                            events={events}
                            startAccessor="start"
                            endAccessor="end"
                            views={[Views.MONTH, Views.WEEK, Views.DAY]}
                            defaultView={view}
                            view={view}
                            onView={setView}
                            date={currentDate}
                            onNavigate={handleNavigate}
                            eventPropGetter={eventStyleGetter}
                            onSelectEvent={onSelectEvent}
                            style={{ height: "100%", color: "#000000" }}
                            scrollToTime={scrollToTime}
                        />
                    </div>
                    <div className="panel min-w-0">
                        <AgendaSection failed={failed}
                            events={events} 
                            onEventClick={(event) => onSelectEvent(event)} 
                        />
                    </div>
                </div>
            )}
            <EventModal 
                isOpen={!!selectedEvent} 
                onClose={closeModal}
                text={selectedEvent?.title || ""}>
                {selectedEvent && (
                    <div>
                        <p>
                            <strong>Start:</strong>{" "}
                            {moment(selectedEvent.start).format("MMMM D, YYYY h:mm A")}
                        </p>
                        <p>
                            <strong>End:</strong>{" "}
                            {moment(selectedEvent.end).format("MMMM D, YYYY h:mm A")}
                        </p>
                        <p>
                            <strong>Driving:</strong>{" "}
                            {selectedEvent.isDriving ? "You are driving" : "Not Driving"}
                        </p>
                    </div>
                )}
            </EventModal>
        </div>
    );
}
