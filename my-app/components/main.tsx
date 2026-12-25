import Image from "next/image";

export default function Main() {
    return (
        <main className="w-full flex-1 bg-mist pb-12">
            <div className="bg-white">
                <Image src="/Hero.svg" alt="" width={1440} height={234} priority
                    className="mx-auto h-auto w-full max-w-screen-2xl" />
            </div>
            <div className="mx-auto max-w-5xl px-gutter">
                <div className="mx-auto max-w-2xl py-10 text-center sm:py-14">
                    <h1 className="text-4xl font-bold tracking-tight text-d sm:text-5xl">
                        Solving the <span className="text-brand">daily drive</span>
                    </h1>
                    <p className="mt-4 text-lg leading-relaxed text-gray">
                        Plan rides to school, camp and practice with other families.
                        See who’s driving and when, all in one place.
                    </p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                    <section className="panel">
                        <div className="mb-4 h-1.5 w-10 rounded-full bg-yellow" />
                        <h2 className="text-xl font-semibold">How it works</h2>
                        <p className="mt-2 leading-7 text-gray">
                            Create a carpool or join one with a code. Add your riders and
                            driving availability so Poolerz can build a shared schedule.
                        </p>
                    </section>
                    <section className="panel">
                        <div className="mb-4 h-1.5 w-10 rounded-full bg-p" />
                        <h2 className="text-xl font-semibold">About us</h2>
                        <p className="mt-2 leading-7 text-gray">
                            An Atlanta mom founded Poolerz in 2024 to help busy families
                            share the driving and spend less time coordinating rides.
                        </p>
                    </section>
                </div>
            </div>
        </main>
    );
}
