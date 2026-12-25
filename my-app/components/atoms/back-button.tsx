import { MouseEventHandler } from "react";
import Image from "next/image";

interface Props {
    onClick?: MouseEventHandler<HTMLButtonElement>;
    disabled?: boolean;
}

export default function BackButton({ onClick, disabled }: Props) {
    return (
        <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1 rounded-control text-sm font-semibold text-brand hover:underline"
            onClick={onClick}
            disabled={disabled}
        >
            <Image src="/back-arrow2.svg" alt="" width={22} height={22} />
            Back
        </button>
    );
}
