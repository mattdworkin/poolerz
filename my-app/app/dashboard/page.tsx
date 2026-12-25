import { auth } from "@/auth";
import Header from "@/components/header";
import Login from "@/components/login";
import CalendarView from "@/components/dashboard-calendar";
import Footer from "@/components/footer";

export default async function Page() {
    const session = await auth();

    return (
        <div className="flex min-h-screen flex-col items-center bg-mist text-d">
            <Header
                userId={session?.user?.id}
                isFormComplete={true}
                currentPath={"/dashboard"}
            />

            {session?.user?.id ? (
                <main className="mx-auto w-full max-w-screen-2xl flex-1 px-gutter py-8">
                    <h1 className="page-title mb-6">Dashboard</h1>
                    <CalendarView userId={session.user.id} />
                </main>
            ) : (
                <Login />
            )}

            <Footer />
        </div>
    );
}
