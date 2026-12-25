interface Props {
    text: string;
    type?:
        | "primary"
        | "secondary"
        | "cancel"
        | "remove"
        | "login"
        | "signup"
        | "aysbutton"
        | "dropdown";
    onClick?: () => void;
    submit?: boolean;
    icon?: React.ReactNode;
    disabled?: boolean;
    width?: string | number;
    children?: React.ReactNode;
}

export default function Button({
    icon = undefined,
    text,
    type = "primary",
    onClick,
    width,
    disabled = false,
    submit = false,
    children,
}: Props) {
    const styles = {
        primary: "action",
        login: "action",
        secondary: "text-brand hover:bg-mist",
        cancel: "border border-line bg-white text-d hover:bg-mist",
        remove: "text-darkred hover:bg-red/5",
        signup: "bg-white text-brand hover:bg-mist",
        dropdown: "bg-white text-brand hover:bg-mist",
        aysbutton: "text-brand hover:bg-mist",
    };

    return (
        <button
            onClick={onClick}
            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed ${styles[type]}`}
            disabled={disabled}
            type={submit ? "submit" : "button"}
            style={{ width }}
            title={text}
        >
            <span className="line-clamp-1">{children || text}</span>
            {icon ? (
                <span className="ml-1 flex items-center">{icon}</span>
            ) : null}
        </button>
    );
}
