"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BackButton from "@/components/atoms/back-button";
import AddModal from "@/components/modals/add-modal";
import DaySelector, { DAYS_OF_WEEK } from "./atoms/day-selector";
import Button from "@/components/atoms/Button";
import Loading from "./icons/Loading";

interface JoinCarpoolProps {
    userId: string | undefined;
}

interface CarpoolDoc {
    carpoolID: string;
    createCarpoolData: {
        creatorId: string;
        carpoolName: string;
        carpoolLocation: {
            name: string;
            address: string;
            city: string;
            state: string;
            zipCode: string;
        };
        carpoolDays: number[];
        notes: string;
        carpoolMembers: string[];
        isClosed?: boolean;
    };
}

function parseTimeFromNotes(notes: string): string {
    const prefix = "Times:";
    const prefixIndex = notes.indexOf(prefix);
    if (prefixIndex === -1) return "N/A";
    const afterPrefix = notes.substring(prefixIndex + prefix.length).trim();
    const periodIndex = afterPrefix.indexOf(".");
    const timeString =
        periodIndex === -1
            ? afterPrefix
            : afterPrefix.substring(0, periodIndex).trim();

    const timeRegex = /(\d{2}):(\d{2})-(\d{2}):(\d{2})/g;
    const matches = [...timeString.matchAll(timeRegex)];

    if (matches.length === 0) return "N/A";

    const [startHour, startMinute, endHour, endMinute] = matches[0]
        .slice(1)
        .map(Number);

    const start = convertTo12HourFormat(startHour, startMinute);
    const end = convertTo12HourFormat(endHour, endMinute);

    return `${start} - ${end}`;
}

function convertTo12HourFormat(hour: number, minute: number): string {
    const period = hour >= 12 ? "PM" : "AM";
    const adjustedHour = hour % 12 || 12; // Convert 0 to 12 for 12-hour format
    return `${adjustedHour}:${minute.toString().padStart(2, "0")} ${period}`;
}

function decodeDays(dayNumbers: number[]): string {
    return dayNumbers
        .map((num) => {
            const found = DAYS_OF_WEEK.find((d) => d.number === num);
            return found ? found.name : "??";
        })
        .join(", ");
}

export default function JoinCarpool({ userId }: JoinCarpoolProps) {
    const router = useRouter();

    const [step, setStep] = useState<"codeEntry" | "form">("codeEntry");

    // 1) Code Entry state
    const [joinCode, setJoinCode] = useState("");
    const [carpoolDoc, setCarpoolDoc] = useState<CarpoolDoc | null>(null);
    const [isEnterVisible, setIsEnterVisible] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [fetchError, setFetchError] = useState("");
    const [isBackModalOpen, setIsBackModalOpen] = useState(false);

    // 2) Join Form state
    const [riders, setRiders] = useState<
        { id: string; name: string; selected: boolean }[]
    >([]);
    const [address, setAddress] = useState("");
    const [city, setCity] = useState("");
    const [stateField, setStateField] = useState("");
    const [zip, setZip] = useState("");
    const [drivingAvailability, setDrivingAvailability] = useState<string[]>(
        []
    );
    const [carCapacity, setCarCapacity] = useState("");
    const [additionalNotes, setAdditionalNotes] = useState("");
    const [error, setError] = useState("");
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
                const children = doc?.[0]?.userFormData?.children || []; // had to make this change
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

    useEffect(() => {
        setFetchError("");
        setCarpoolDoc(null);
        setIsEnterVisible(false);
        setLoading(false);
        if (joinCode.length !== 6) return;

        const controller = new AbortController();
        const { signal } = controller;
        setLoading(true);
        fetch(`/api/create-carpool-data?carpoolId=${encodeURIComponent(joinCode)}`, { signal })
            .then(async (response) => {
                const data = await response.json();
                if (signal.aborted) return;
                const doc = Array.isArray(data.createCarpoolData)
                    ? data.createCarpoolData[0]
                    : data.createCarpoolData;
                if (!response.ok || !doc) {
                    setFetchError(data.error === "Failure with GET create-carpool-data"
                        ? "No carpool found for that code."
                        : "Couldn’t check the code. Please try again.");
                    return;
                }
                setCarpoolDoc(doc);
                setIsEnterVisible(true);
            })
            .catch(() => {
                if (!signal.aborted) setFetchError("Couldn’t check the code. Please try again.");
            })
            .finally(() => {
                if (!signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [joinCode]);

    const handleEnterClick = () => {
        if (!carpoolDoc) return;

        // first check if carpool is closed
        if (carpoolDoc.createCarpoolData.isClosed) {
            setError("Carpool is closed and cannot be joined.");
            return;
        }

        // check if user is already member of carpool
        const members = carpoolDoc.createCarpoolData.carpoolMembers || [];
        if (Array.isArray(members) && members.includes(userId || "")) {
            setError("You are already a member of this carpool.");
            return;
        }

        setIsConfirmModalOpen(true);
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

    const handleConfirmNo = () => {
        setIsConfirmModalOpen(false);
    };

    const handleConfirmYes = () => {
        setIsConfirmModalOpen(false);
        setStep("form");
    };

    // toggle child's selected state
    const handleRiderToggle = (id: string) => {
        setRiders((prev) =>
            prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
        );
    };

    // enable/disable submit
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
        e.preventDefault();
        if (!carpoolDoc) {
            setError("Carpool data not loaded. Please try again.");
            setLoading(false);
            return;
        }
        const selectedDaysAsInt = drivingAvailability
            .map(
                (dayAbbr) =>
                    DAYS_OF_WEEK.find((day) => day.value === dayAbbr)?.number
            )
            .filter((num): num is number => num !== undefined)
            .sort((a, b) => a - b);

        // get selected riders
        const selectedRiderNames: string[] = riders
            .filter((rider) => rider.selected)
            .map((rider) => rider.name);

        const joinUserData: JoinCarpoolData = {
            userLocation: {
                address,
                city,
                state: stateField,
                zipCode: zip,
            },
            carpools: [
                {
                    carpoolId: carpoolDoc.carpoolID,
                    riders: selectedRiderNames,
                    notes: additionalNotes,
                    drivingAvailability: selectedDaysAsInt,
                    carCapacity: Number(carCapacity),
                },
            ],
        };

        try {
            // reformat so that's similar to createCarpoolData
            const combine = {
                userId: userId,
                createCarpoolData: carpoolDoc.createCarpoolData,
                joinData: joinUserData,
            };

            const response = await fetch("/api/join-carpool-data", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ joinCarpoolData: combine }),
            });
            const result = await response.json();
            if (!response.ok) {
                setError(result.error || "Failed to add member to carpool.");
                setLoading(false);
                return;
            }
            
            // Wait for navigation to complete before resetting loading state
            await router.push(
                `/carpool-joined?joinCode=${joinCode}&poolName=${encodeURIComponent(
                    carpoolDoc.createCarpoolData.carpoolName
                )}`
            );
        } catch (error: unknown) {
            console.error("Error submitting form:", error);
            setError("Internal Server Error. Please try again.");
            setLoading(false);
        }
    };

    // Step 1: Code Entry
    if (step === "codeEntry") {
        return (
            <div className="w-full h-full">
                {/* Back Button first to align with header*/}
                <div className="flex justify-start items-start w-11/12 mx-auto px-1">
                    <BackButton onClick={handleBackClick} />
                </div>
                <div className="panel mx-auto mt-6 flex w-11/12 max-w-lg flex-col items-center gap-5 text-center">
                    <h1 className="page-title">Join a carpool</h1>
                    <p>Enter the six-character code from your carpool organizer.</p>
                    <div className="grid w-full max-w-sm grid-cols-6 gap-1 sm:gap-2">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <input
                                key={index}
                                type="text"
                                maxLength={1}
                                value={joinCode[index] || ""}
                                onChange={(e) => {
                                    const value = e.target.value.toLowerCase();
                                    if (
                                        /^[a-z0-9]$/.test(value) ||
                                        value === ""
                                    ) {
                                        const newCode =
                                            joinCode.substring(0, index) +
                                            value +
                                            joinCode.substring(index + 1);
                                        setJoinCode(newCode);
                                        if (value && index < 5) {
                                            const nextInput =
                                                document.getElementById(
                                                    `code-input-${index + 1}`
                                                );
                                            nextInput?.focus();
                                        }
                                    }
                                }}
                                onPaste={(e) => {
                                    e.preventDefault();
                                    const pastedValue = e.clipboardData
                                        .getData("text")
                                        .toLowerCase();
                                    const sanitizedValue = pastedValue
                                        .split("")
                                        .filter((char) =>
                                            /^[a-z0-9]$/.test(char)
                                        )
                                        .slice(0, 6)
                                        .join("");
                                    setJoinCode(sanitizedValue);
                                }}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === "Backspace" &&
                                        !joinCode[index] &&
                                        index > 0
                                    ) {
                                        const prevInput =
                                            document.getElementById(
                                                `code-input-${index - 1}`
                                            );
                                        prevInput?.focus();
                                    }
                                }}
                                id={`code-input-${index}`}
                                aria-label={`Join code character ${index + 1}`}
                                autoCapitalize="none"
                                className="field min-w-0 text-center text-xl font-bold !px-0"
                            />
                        ))}
                    </div>
                    {fetchError && (
                        <p role="alert" className="text-red text-sm text-center">
                            {fetchError}
                        </p>
                    )}
                    {isEnterVisible && carpoolDoc && (
                        <div className="flex flex-col justify-center items-center">
                            <Button text="Continue" onClick={handleEnterClick} />
                            {error && (
                                <p role="alert" className="text-red text-sm text-center mt-4">
                                    {error}
                                </p>
                            )}
                        </div>
                    )}
                    {loading && (
                        <div className="flex justify-center">
                            <Loading />
                        </div>
                    )}
                    {/* Confirmation Modal */}
                    <AddModal
                        isOpen={isConfirmModalOpen}
                        text="Join Carpool?"
                        onClose={handleConfirmNo}
                    >
                        <div className="flex flex-col gap-4">
                            <p className="text-black font-bold font-['Open Sans']">
                                {carpoolDoc?.createCarpoolData.carpoolName}
                            </p>
                            <p className="text-black font-normal font-['Open Sans']">
                                Occurs Every:{" "}
                                {decodeDays(
                                    carpoolDoc?.createCarpoolData.carpoolDays ||
                                        []
                                )}
                                <br />
                                Time:{" "}
                                {parseTimeFromNotes(
                                    carpoolDoc?.createCarpoolData.notes || ""
                                )}
                            </p>
                            <div className="flex justify-end gap-4">
                                <Button
                                    text="No"
                                    type="aysbutton"
                                    onClick={handleConfirmNo}
                                />
                                <Button
                                    text="Yes"
                                    type="primary"
                                    onClick={handleConfirmYes}
                                />
                            </div>
                        </div>
                    </AddModal>
                    {/* Back Confirmation Modal */}
                    <AddModal
                        isOpen={isBackModalOpen}
                        text="Are you sure?"
                        onClose={handleCancelBack}
                    >
                        <div className="flex flex-col gap-4">
                            <p className="text-black">
                                Returning to the previous page will lose all
                                progress. The join code for this carpool will
                                not be saved.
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
            </div>
        );
    }

    // Step 2: Join Form
    return (
        <>
            <div className="mx-auto flex w-11/12 max-w-5xl flex-col gap-6 pb-10">
                <div>
                    <BackButton onClick={handleBackClick} />
                </div>
                <header>
                    <h1 className="page-title break-words">Join {carpoolDoc?.createCarpoolData.carpoolName}</h1>
                    <p className="mt-2 text-sm">Fields marked with <span className="text-red">*</span> are required.</p>
                </header>
                <div className="panel">
                    <form
                        onSubmit={handleSubmit}
                        className="grid gap-6 lg:grid-cols-2 lg:gap-10"
                    >
                        <div className="flex min-w-0 flex-col gap-6">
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
                                            <span className="text-black">
                                                {rider.name}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            {/* Your Address */}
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
                            {/* Carpool Info */}
                            <div className="flex min-w-0 flex-col gap-2">
                                <h2 className="text-sm font-semibold">
                                    {carpoolDoc?.createCarpoolData.carpoolName}{" "}
                                    Information
                                </h2>
                                <p className="text-black">
                                    Occurs Every:{" "}
                                    {decodeDays(
                                        carpoolDoc?.createCarpoolData
                                            .carpoolDays || []
                                    )}
                                    <br />
                                    Time:{" "}
                                    {parseTimeFromNotes(
                                        carpoolDoc?.createCarpoolData.notes ||
                                            ""
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-col gap-6">
                            {/* Driving Availability */}
                            <DaySelector
                                label="Your driving availability"
                                selected={drivingAvailability}
                                onChange={setDrivingAvailability}
                            />
                            {/* Car Capacity */}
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
                            {/* Additional Notes */}
                            <div className="flex min-w-0 flex-col gap-2">
                                <label htmlFor="additionalNotes" className="text-sm font-semibold">
                                    Additional notes
                                </label>
                                <textarea
                                    placeholder="Enter comments, accommodations, etc."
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
                                text={loading ? "Saving…" : "Join carpool"}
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
}
