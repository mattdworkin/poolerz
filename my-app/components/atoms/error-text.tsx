interface Props {
    id?: string;
    error?: string;
}

export default function ErrorText({ id, error }: Props) {
    return (
        <>
            {error ? (
                <div role="alert" id={id} className="mt-1 text-sm text-darkred">
                    {error}
                </div>
            ) : null}
        </>
    );
}
