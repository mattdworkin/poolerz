import { signIn } from "@/auth";

export default function Login() {
    return (
        <form className="my-auto py-8" action={async () => {
            "use server";
            await signIn("google", { callbackUrl: "/" });
        }}>
            <button type="submit" className="action">Sign in with Google</button>
        </form>
    );
}
