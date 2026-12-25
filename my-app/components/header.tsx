"use client";

import { useRef, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";

interface HeaderProps {
    userId: string | undefined;
    isFormComplete: boolean;
    currentPath: string;
}

export default function Header({ userId, isFormComplete, currentPath }: HeaderProps) {
    const [open, setOpen] = useState(false);
    const toggle = useRef<HTMLButtonElement>(null);
    const showLinks = userId && isFormComplete;
    const inCarpools = ["/join-carpool", "/create-carpool", "/carpool-joined", "/carpool-created"]
        .includes(currentPath) || currentPath.startsWith("/pool-info");

    return (
        <header className="relative z-20 w-full border-b border-line bg-white text-d"
            onKeyDown={(event) => {
                if (open && event.key === "Escape") {
                    setOpen(false);
                    toggle.current?.focus();
                }
            }}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
        >
            <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-3 px-gutter py-4">
                <Link href="/" aria-label="Poolerz home">
                    <Image width={691} height={118} src="/Poolerz.io.png" alt="Poolerz"
                        priority sizes="(min-width: 640px) 175px, 140px"
                        className="h-auto w-[140px] sm:w-[175px]" />
                </Link>
                {showLinks && (
                    <button ref={toggle} type="button" aria-label="Toggle navigation"
                        aria-controls="navigation" aria-expanded={open}
                        onClick={() => setOpen(!open)} className="rounded-control p-2 md:hidden">
                        <Image src="/burger-menu.svg" alt="" width={28} height={28} />
                    </button>
                )}
                <nav id="navigation" aria-label="Main"
                    className={showLinks
                        ? `${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-2 bg-white p-4 shadow-panel md:static md:flex md:flex-row md:items-center md:p-0 md:shadow-none`
                        : "flex"}>
                    {showLinks && ["Dashboard", "Carpools", "Profile"].map((label) => {
                        const href = label === "Profile" ? "/user-profile" : "/" + label.toLowerCase();
                        const active = currentPath === href || (label === "Carpools" && inCarpools);
                        return (
                            <Link key={href} href={href} onClick={() => setOpen(false)}
                                aria-current={currentPath === href ? "page" : active ? "location" : undefined}
                                className={`rounded-control px-4 py-3 text-sm font-semibold hover:bg-mist ${active ? "bg-mist text-brand underline decoration-2 underline-offset-4" : "text-gray"}`}>
                                {label}
                            </Link>
                        );
                    })}
                    <button type="button" className="action" onClick={() => userId ? signOut() : signIn("google")}>
                        {userId ? "Log Out" : "Log In"}
                    </button>
                </nav>
            </div>
        </header>
    );
}
