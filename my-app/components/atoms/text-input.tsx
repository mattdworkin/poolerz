import React, { ReactNode, useId, useState } from "react";
import ErrorText from "./error-text";
import keyboardScroll from "@lib/keyboard-scroll";

interface Props {
    label?: ReactNode;
    disabled?: boolean;
    onChange?: (value: string) => void;
    formValue?: { name?: string; [key: string]: string | undefined };
    currentValue?: string;
    placeholder?: string;
    error?: string;
    inputType?: string;
    required?: boolean;
}

export default function TextInput({
    label = "",
    disabled = false,
    onChange,
    formValue = {},
    currentValue = "",
    placeholder = "",
    error = "",
    inputType = "text",
    required = false,
}: Props) {
    const generatedId = useId();
    const id = formValue.id || generatedId;
    const [value, setValue] = useState(currentValue);

    return (
        <div className="flex flex-col w-full">
            {label && (
                <label
                    className="text-black text-base font-normal leading-normal"
                    htmlFor={id}
                >
                    {label}
                    {required && (
                        <span className="text-darkred text-sm">*</span>
                    )}
                </label>
            )}
            <input
                type={inputType}
                onFocus={(e) => keyboardScroll(e)}
                {...formValue}
                id={id}
                disabled={disabled || Boolean(formValue.disabled)}
                aria-label={label ? undefined : placeholder}
                aria-required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`field ${error ? "border-darkred" : ""}`}
                onClick={(event) => {
                    event.stopPropagation();
                }}
                onChange={(event) => {
                    setValue(event.target.value);
                    if (onChange) {
                        onChange(event.target.value);
                    }
                }}
                placeholder={placeholder}
                value={value}
            />
            <ErrorText id={`${id}-error`} error={error} />
        </div>
    );
}
