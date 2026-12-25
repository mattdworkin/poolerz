"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AddModal from "@/components/modals/add-modal";
import DaySelector, { DAYS_OF_WEEK } from "./atoms/day-selector";
import Button from "@/components/atoms/Button";
import BackButton from "@/components/atoms/back-button";

interface CreateCarpoolProps {
    userId: string;
}

const CreateCarpool: React.FC<CreateCarpoolProps> = ({ userId }) => {
    const router = useRouter();

    const [poolName, setPoolName] = useState("");
    const [sharedLocation, setSharedLocation] = useState<SharedLocation>({
        name: "",
        address: "",
        city: "",
        state: "",
        zipCode: "",
    });
    const [selectedDays, setSelectedDays] = useState<string[]>([]);
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [address, setAddress] = useState("");
    const [city, setCity] = useState("");
    const [stateField, setStateField] = useState("");
    const [zip, setZip] = useState("");
    const [riders, setRiders] = useState<
        { id: string; name: string; selected: boolean }[]
    >([]);
    const [drivingAvailability, setDrivingAvailability] = useState<string[]>(
        []
    );
    const [carCapacity, setCarCapacity] = useState("");
    const [error, setError] = useState("");
    const [isBackModalOpen, setIsBackModalOpen] = useState(false);
    const [additionalNotes, setAdditionalNotes] = useState("");
    const [isSubmitDisabled, setIsSubmitDisabled] = useState(true);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!userId) return;
        fetch(`/api/user-form-data?userId=${userId}`)
            .then((res) => {
                if (!res.ok) {
                    throw new Error("Failed to fetch user form data");
                }
                return res.json();
            })
            .then((data) => {
                const doc = data.userFormData;
                const children = doc?.[0]?.userFormData?.children || [];
                const mapped = children.map((child: { id?: string; name: string }, idx: number) => ({
                    id: child.id || `child-${idx}`,
                    name: child.name,
                    selected: false,
                }));
                setRiders(mapped);

                const userAddress = doc?.[0]?.userFormData?.location || {};
                setAddress(userAddress.address || "");
                setCity(userAddress.city || "");
                setStateField(userAddress.state || "");
                setZip(userAddress.zipCode || "");
            })
            .catch((err) => {
                console.error(err);
                setError("Could not load children from profile.");
            });
    }, [userId]);

    const handleRiderToggle = (id: string) => {
        setRiders((prev) =>
            prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
        );
    };

    const handleBackClick = () => {
        setIsBackModalOpen(true);
    };

    const handleConfirmBack = () => {
        setIsBackModalOpen(false);
        router.back();
    };

    const handleCancelBack = () => {
        setIsBackModalOpen(false);
    };

    useEffect(() => {
        if (
            address.trim() &&
            city.trim() &&
            stateField.trim() &&
            zip.trim() &&
            carCapacity.trim() &&
            drivingAvailability.length > 0
        ) {
            setIsSubmitDisabled(false);
        } else {
            setIsSubmitDisabled(true);
        }
    }, [address, city, stateField, zip, carCapacity, drivingAvailability]);

    const handleSubmit = async (e: React.FormEvent) => {
        setLoading(true);
        setIsSubmitDisabled(true);
        e.preventDefault();
        setError("");

        if (
            !poolName.trim() ||
            !sharedLocation.name.trim() ||
            !sharedLocation.address.trim() ||
            !sharedLocation.city.trim() ||
            !sharedLocation.state.trim() ||
            !sharedLocation.zipCode.trim() ||
            selectedDays.length === 0 ||
            !startTime ||
            !endTime
        ) {
            setError("Please fill in all required fields!");
            setLoading(false);
            setIsSubmitDisabled(false);
            return;
        }

        const times = selectedDays.map((day) => ({
            day,
            timeRange: `${startTime}-${endTime}`,
        }));

        const formattedTimes = times
            .map(({ day, timeRange }) => `${day}: ${timeRange}`)
            .join(", ");

        // map days to int
        const selectedDaysAsInt = selectedDays
            .map(
                (dayAbbr) =>
                    DAYS_OF_WEEK.find((day) => day.value === dayAbbr)?.number
            )
            .filter((num): num is number => num !== undefined)
            .sort((a, b) => a - b);

        // LOOK INTO: why this is needed for app to run
        const notesWithTime = additionalNotes
            ? `Times: ${formattedTimes}. Additional Notes: ${additionalNotes}`
            : `Times: ${formattedTimes}`;

        const formData = {
            creatorId: userId,
            carpoolName: poolName,
            carpoolLocation: sharedLocation,
            carpoolDays: selectedDaysAsInt,
            startTime: startTime,
            endTime: endTime,
            notes: notesWithTime,
            carpoolMembers: [userId],
            isClosed: false,
        };

        try {
            const response = await fetch("/api/create-carpool-data", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ createCarpoolData: formData }),
            });

            const result = await response.json();
            if (!response.ok) {
                setError(result.error || "Failed to create carpool.");
                return;
            }
            // now post to user-carpool data
            const joinUserData: JoinCarpoolData = {
                userLocation: {
                    address,
                    city,
                    state: stateField,
                    zipCode: zip,
                },
                carpools: [
                    {
                        carpoolId: result.joinCode,
                        riders: riders
                            .filter((rider) => rider.selected)
                            .map((rider) => rider.name),
                        notes: additionalNotes,
                        drivingAvailability: selectedDaysAsInt,
                        carCapacity: Number(carCapacity),
                    },
                ],
            };
            const combine = {
                userId: userId,
                createCarpoolData: formData,
                joinData: joinUserData,
            };
            const response2 = await fetch("/api/join-carpool-data", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ joinCarpoolData: combine }),
            });
            const result2 = await response2.json();
            if (!response2.ok) {
                setError(result2.error || "Failed to create carpool.");
                return;
            }
            router.push(
                `/carpool-created?joinCode=${
                    result.joinCode
                }&poolName=${encodeURIComponent(poolName)}`
            );
        } catch (error: unknown) {
            console.error("Error submitting form:", error);
            setError("Internal Server Error. Please try again.");
        } finally {
            setLoading(false);
            setIsSubmitDisabled(false);
        }
    };

    return (
        <>
            {/* Back Button first to align with header*/}
            <div className="mx-auto flex w-11/12 max-w-5xl flex-col gap-6 pb-10">
                <div>
                    <BackButton onClick={handleBackClick} />
                </div>
                <header>
                    <h1 className="page-title break-words">Create a carpool</h1>
                    <p className="mt-2 text-sm">Fields marked with <span className="text-red">*</span> are required.</p>
                </header>
                <div className="panel">
                    <form
                        onSubmit={handleSubmit}
                        className="grid gap-6 lg:grid-cols-2 lg:gap-10"
                    >
                        <div className="flex min-w-0 flex-col gap-6">
                            {/* Pool Name Field */}
                            <div className="flex flex-col gap-2">
                                <label htmlFor="poolName" className="text-sm font-semibold">
                                    Pool name{" "}
                                    <span className="text-red">*</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Enter pool name"
                                    id="poolName"
                                    value={poolName}
                                    onChange={(e) =>
                                        setPoolName(e.target.value)
                                    }
                                    className="field"
                                />
                            </div>
                            {/* Shared Location Field */}
                            <div className="flex flex-col gap-2">
                                <label htmlFor="sharedLocation.name" className="text-sm font-semibold">
                                    Shared location{" "}
                                    <span className="text-red">*</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Enter location name"
                                    id="sharedLocation.name"
                                    value={sharedLocation.name}
                                    onChange={(e) =>
                                        setSharedLocation({
                                            ...sharedLocation,
                                            name: e.target.value,
                                        })
                                    }
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="Enter address"
                                    aria-label="Street address"
                                    value={sharedLocation.address}
                                    onChange={(e) =>
                                        setSharedLocation({
                                            ...sharedLocation,
                                            address: e.target.value,
                                        })
                                    }
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="Enter city"
                                    aria-label="City"
                                    value={sharedLocation.city}
                                    onChange={(e) =>
                                        setSharedLocation({
                                            ...sharedLocation,
                                            city: e.target.value,
                                        })
                                    }
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="Enter state"
                                    aria-label="State"
                                    value={sharedLocation.state}
                                    onChange={(e) =>
                                        setSharedLocation({
                                            ...sharedLocation,
                                            state: e.target.value,
                                        })
                                    }
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="Enter zip code"
                                    aria-label="ZIP code"
                                    value={sharedLocation.zipCode}
                                    onChange={(e) =>
                                        setSharedLocation({
                                            ...sharedLocation,
                                            zipCode: e.target.value,
                                        })
                                    }
                                    className="field"
                                />
                            </div>
                            <DaySelector
                                label="Carpool days"
                                selected={selectedDays}
                                onChange={setSelectedDays}
                            />
                            {/* Start Time Field */}
                            <div className="flex flex-col sm:flex-row gap-3 w-full justify-between">
                                <div className="flex min-w-0 flex-col gap-2 w-full">
                                    <label htmlFor="startTime" className="text-sm font-semibold">
                                        Start time{" "}
                                        <span className="text-red">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        id="startTime"
                                        value={startTime}
                                        onChange={(e) =>
                                            setStartTime(e.target.value)
                                        }
                                        className="field"
                                    />
                                </div>
                                <div className="flex min-w-0 flex-col gap-2 w-full">
                                    <label htmlFor="endTime" className="text-sm font-semibold">
                                        End time{" "}
                                        <span className="text-red">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        id="endTime"
                                        value={endTime}
                                        onChange={(e) =>
                                            setEndTime(e.target.value)
                                        }
                                        className="field"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-col gap-6">
                            <DaySelector
                                label="Your driving availability"
                                selected={drivingAvailability}
                                onChange={setDrivingAvailability}
                            />
                            <div className="flex min-w-0 flex-col gap-2">
                                <label htmlFor="address" className="text-sm font-semibold">
                                    Your address{" "}
                                    <span className="text-red">*</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="Address"
                                    id="address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="City"
                                    aria-label="City"
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="State"
                                    aria-label="State"
                                    value={stateField}
                                    onChange={(e) =>
                                        setStateField(e.target.value)
                                    }
                                    className="field"
                                />
                                <input
                                    type="text"
                                    placeholder="Zip Code"
                                    aria-label="ZIP code"
                                    value={zip}
                                    onChange={(e) => setZip(e.target.value)}
                                    className="field"
                                />
                            </div>
                            <div className="flex min-w-0 flex-col gap-2">
                                <h2 className="text-sm font-semibold">
                                    Riders <span className="text-red">*</span>
                                </h2>
                                <div className="flex flex-wrap gap-3">
                                    {riders.map((rider) => (
                                        <label
                                            key={rider.id}
                                            className="flex min-h-11 items-center gap-2 rounded-xl bg-mist px-3 break-all"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={rider.selected}
                                                onChange={() =>
                                                    handleRiderToggle(rider.id)
                                                }

                                                className="h-5 w-5 shrink-0 accent-brand"
                                            />
                                            <span className="text-gray">
                                                {rider.name}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div className="flex min-w-0 flex-col gap-2">
                                <label htmlFor="carCapacity" className="text-sm font-semibold">
                                    Car capacity{" "}
                                    <span className="text-red">*</span>
                                </label>
                                <input
                                    type="number"
                                    placeholder="Enter capacity (max 8)"
                                    id="carCapacity"
                                    value={carCapacity}
                                    onChange={(e) =>
                                        setCarCapacity(e.target.value)
                                    }
                                    className="field"
                                    max={8}
                                />
                            </div>
                            {/* Additional Notes Field */}
                            <div className="flex min-w-0 flex-col gap-2">
                                <label htmlFor="additionalNotes" className="text-sm font-semibold">
                                    Additional notes
                                </label>
                                <textarea
                                    placeholder="Enter any additional notes (optional)"
                                    id="additionalNotes"
                                    value={additionalNotes}
                                    onChange={(e) =>
                                        setAdditionalNotes(e.target.value)
                                    }
                                    className="field"
                                    rows={3}
                                />
                            </div>
                            {error && (
                                <p role="alert" className="text-red text-sm">{error}</p>
                            )}

                            <Button
                                submit
                                disabled={isSubmitDisabled || loading}
                                text={loading ? "Saving…" : "Create carpool"}
                            />
                        </div>
                    </form>
                </div>
                {/* Back Confirmation Modal */}
                <AddModal
                    isOpen={isBackModalOpen}
                    text="Are you sure?"
                    onClose={handleCancelBack}
                >
                    <div className="flex flex-col gap-4">
                        <p className="text-black">
                            Returning to the previous page will lose all
                            progress. The information for this carpool will not
                            be saved.
                        </p>
                        <div className="flex justify-end gap-4">
                            <Button
                                text="No, continue"
                                type="aysbutton"
                                onClick={handleCancelBack}
                            />
                            <Button
                                text="Yes, go back"
                                type="primary"
                                onClick={handleConfirmBack}
                            />
                        </div>
                    </div>
                </AddModal>
            </div>
        </>
    );
};

export default CreateCarpool;
